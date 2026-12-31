import { prisma } from './db';
import { parseJsonArray } from './json-fields';
import type { TempatArtikel } from './peta-artikel';
import { unstable_cache } from 'next/cache';

// Cache windows. Detail pages are long-lived and refreshed on demand from
// src/lib/revalidate.ts whenever admin/API writes happen. NOTE: Next.js uses
// the *shortest* revalidate of any cached query on a page, so a short value
// here would silently make every ISR page re-render that often.
const WEEK = 60 * 60 * 24 * 7;
const DAY = 60 * 60 * 24;
const HOUR = 60 * 60;

export type ListingQueryOptions = {
  search?: string;
  categorySlug?: string;
  citySlug?: string;
  priceRange?: string;
  facility?: string;
  /** 'photo' = places with a photo first, newest first within each group. */
  sort?: 'photo' | 'latest' | 'rating' | 'name' | 'featured';
  page?: number;
  limit?: number;
  includeDrafts?: boolean;
};

async function listListingsUncached(opts: ListingQueryOptions) {
  const {
    search,
    categorySlug,
    citySlug,
    priceRange,
    facility,
    sort = 'latest',
    page = 1,
    limit = 12,
    includeDrafts = false,
  } = opts;

  const where: Record<string, unknown> = {};
  if (!includeDrafts) where.status = 'published';
  if (categorySlug) where.category = { slug: categorySlug };
  if (citySlug) where.city = { slug: citySlug };
  if (priceRange) where.priceRange = priceRange;
  if (facility) where.facilities = { contains: `"${facility}"` };
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { description: { contains: search } },
      { shortDescription: { contains: search } },
      { address: { contains: search } },
    ];
  }

  const include = {
    category: { select: { name: true, slug: true } },
    city: { select: { name: true, slug: true } },
  };

  if (sort === 'photo') {
    // Two ranges read as one list: every place with a photo, then the rest.
    const withPhoto = { AND: [where, { featuredImageUrl: { not: null } }] };
    const withoutPhoto = { AND: [where, { featuredImageUrl: null }] };
    const newest = [{ createdAt: 'desc' as const }, { id: 'desc' as const }];
    const skip = (page - 1) * limit;
    const [photoTotal, total] = await Promise.all([
      prisma.listing.count({ where: withPhoto }),
      prisma.listing.count({ where }),
    ]);
    const first =
      skip < photoTotal
        ? await prisma.listing.findMany({ where: withPhoto, orderBy: newest, skip, take: limit, include })
        : [];
    const rest =
      first.length < limit && total > photoTotal
        ? await prisma.listing.findMany({
            where: withoutPhoto,
            orderBy: newest,
            skip: Math.max(0, skip - photoTotal),
            take: limit - first.length,
            include,
          })
        : [];
    return {
      items: [...first, ...rest],
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  let orderBy: Record<string, 'asc' | 'desc'> | Array<Record<string, 'asc' | 'desc'>>;
  switch (sort) {
    case 'rating':
      // id breaks ties so pages never repeat or skip a listing
      orderBy = [{ rating: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }];
      break;
    case 'name':
      orderBy = { name: 'asc' };
      break;
    case 'featured':
      orderBy = [{ isFeatured: 'desc' }, { createdAt: 'desc' }];
      break;
    case 'latest':
    default:
      orderBy = [{ createdAt: 'desc' }, { id: 'desc' }];
      break;
  }

  const [items, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      orderBy,
      take: limit,
      skip: (page - 1) * limit,
      include,
    }),
    prisma.listing.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

const cachedListListings = unstable_cache(
  (opts: ListingQueryOptions) => listListingsUncached(opts),
  ['list-listings'],
  { revalidate: HOUR, tags: ['listings', 'listings-list'] },
);

// "Related" cards on listing detail pages. Kept separate from the list cache
// so creating/editing one listing doesn't invalidate all ~5k detail pages.
const cachedRelatedListings = unstable_cache(
  (opts: ListingQueryOptions) => listListingsUncached(opts),
  ['related-listings'],
  { revalidate: WEEK, tags: ['listings'] },
);

export async function listRelatedListings(opts: ListingQueryOptions) {
  return cachedRelatedListings(opts);
}

export async function listListings(opts: ListingQueryOptions) {
  if (opts.includeDrafts) {
    return listListingsUncached(opts);
  }
  return cachedListListings(opts);
}

async function findListingBySlugUncached(slug: string, includeDrafts = false) {
  const listing = await prisma.listing.findUnique({
    where: { slug },
    include: {
      category: { select: { name: true, slug: true } },
      city: { select: { name: true, slug: true } },
    },
  });
  if (!listing) return null;
  if (!includeDrafts && listing.status !== 'published') return null;
  return {
    ...listing,
    facilitiesList: parseJsonArray<string>(listing.facilities),
    menuHighlightsList: parseJsonArray<string>(listing.menuHighlights),
    galleryImagesList: parseJsonArray<string>(listing.galleryImages),
  };
}

const cachedFindListingBySlug = (slug: string) =>
  unstable_cache(
    () => findListingBySlugUncached(slug, false),
    ['find-listing-by-slug', slug],
    { revalidate: WEEK, tags: ['listings', `listing:${slug}`] },
  )();

export async function findListingBySlug(slug: string, includeDrafts = false) {
  if (includeDrafts) {
    return findListingBySlugUncached(slug, true);
  }
  return cachedFindListingBySlug(slug);
}

async function listArticlesUncached(opts: {
  search?: string;
  categorySlug?: string;
  page?: number;
  limit?: number;
  includeDrafts?: boolean;
}) {
  const {
    search,
    categorySlug,
    page = 1,
    limit = 12,
    includeDrafts = false,
  } = opts;
  const where: Record<string, unknown> = {};
  if (!includeDrafts) where.status = 'published';
  if (categorySlug) where.category = { slug: categorySlug };
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { excerpt: { contains: search } },
      { contentHtml: { contains: search } },
    ];
  }
  const [items, total] = await Promise.all([
    prisma.article.findMany({
      where,
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      take: limit,
      skip: (page - 1) * limit,
      include: { category: { select: { name: true, slug: true } } },
    }),
    prisma.article.count({ where }),
  ]);
  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

const cachedListArticles = unstable_cache(
  (opts: Parameters<typeof listArticlesUncached>[0]) => listArticlesUncached(opts),
  ['list-articles'],
  { revalidate: HOUR, tags: ['articles', 'articles-list'] },
);

export async function listArticles(opts: Parameters<typeof listArticlesUncached>[0]) {
  if (opts.includeDrafts) {
    return listArticlesUncached(opts);
  }
  return cachedListArticles(opts);
}

async function findArticleBySlugUncached(slug: string, includeDrafts = false) {
  const article = await prisma.article.findUnique({
    where: { slug },
    include: { category: { select: { name: true, slug: true } } },
  });
  if (!article) return null;
  if (!includeDrafts && article.status !== 'published') return null;
  const tags = parseJsonArray<string>(article.tags);
  const relatedListingIds = parseJsonArray<string>(article.relatedListingIds);
  const relatedListings = relatedListingIds.length
    ? await prisma.listing.findMany({
        where: { id: { in: relatedListingIds }, status: 'published' },
        include: {
          category: { select: { name: true, slug: true } },
          city: { select: { name: true, slug: true } },
        },
      })
    : [];
  return { ...article, tags, relatedListings };
}

const cachedFindArticleBySlug = (slug: string) =>
  unstable_cache(
    () => findArticleBySlugUncached(slug, false),
    ['find-article-by-slug', slug],
    { revalidate: WEEK, tags: ['articles', `article:${slug}`] },
  )();

export async function findArticleBySlug(slug: string, includeDrafts = false) {
  if (includeDrafts) {
    return findArticleBySlugUncached(slug, true);
  }
  return cachedFindArticleBySlug(slug);
}

/** Name, address and position of the given places, for the maps inside an article. */
export async function listTempatPeta(slugs: string[]): Promise<TempatArtikel[]> {
  if (!slugs.length) return [];
  const rows = await prisma.listing.findMany({
    where: { slug: { in: slugs }, status: 'published' },
    select: { slug: true, name: true, address: true, latitude: true, longitude: true, googleMapsUrl: true },
  });
  return rows.map((l) => ({
    slug: l.slug,
    nama: l.name,
    alamat: l.address,
    coords: l.latitude != null && l.longitude != null ? [l.latitude, l.longitude] : null,
    mapsUrl: l.googleMapsUrl,
  }));
}

export const listCategories = unstable_cache(
  async (type?: 'listing' | 'article') => {
    return prisma.category.findMany({
      where: {
        type: type || undefined,
        ...(type === 'listing' ? { listings: { some: { status: 'published' } } } : {}),
        ...(type === 'article' ? { articles: { some: { status: 'published' } } } : {}),
      },
      orderBy: { name: 'asc' },
    });
  },
  ['categories-list'],
  { revalidate: DAY, tags: ['categories'] }
);

export const listCities = unstable_cache(
  async () => {
    return prisma.city.findMany({
      where: { listings: { some: { status: 'published' } } },
      orderBy: { name: 'asc' },
    });
  },
  ['cities-list'],
  { revalidate: DAY, tags: ['cities'] }
);

const MIN_FACILITY_LISTINGS = 50;

export const listFacilities = unstable_cache(
  async () => {
    const rows = await prisma.listing.findMany({
      where: {
        status: 'published',
        facilities: { not: null },
      },
      select: { facilities: true },
    });
    const counts = new Map<string, number>();
    for (const r of rows) {
      for (const f of parseJsonArray<string>(r.facilities)) {
        const v = f.trim();
        if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
      }
    }
    // The raw data has hundreds of one-off values; a filter only needs the common ones.
    return Array.from(counts)
      .filter(([name, n]) => n >= MIN_FACILITY_LISTINGS && /\p{L}/u.test(name))
      .map(([name]) => name)
      .sort();
  },
  ['facilities-common-names'],
  { revalidate: DAY, tags: ['facilities', 'listings'] }
);

// --- HOMEPAGE CACHED QUERIES ---

const CARD_INCLUDE = {
  category: { select: { name: true, slug: true } },
  city: { select: { name: true, slug: true } },
};

/** Editor's picks in the order they appear; other picks only fill empty spots. */
const EDITOR_SLUGS = ['seasonal-tastes-at-the-westin-jakarta', 'vk-scbd', 'lucky-cat-coffee-kitchen'];

export const getHomepageFeaturedListings = unstable_cache(
  async () => {
    const picks = await prisma.listing.findMany({
      where: { status: 'published', isFeatured: true, featuredImageUrl: { not: null } },
      orderBy: { createdAt: 'desc' },
      include: CARD_INCLUDE,
    });
    const rank = (slug: string) => {
      const i = EDITOR_SLUGS.indexOf(slug);
      return i === -1 ? EDITOR_SLUGS.length : i;
    };
    return picks.sort((x, y) => rank(x.slug) - rank(y.slug)).slice(0, 3);
  },
  ['homepage-editor-picks'],
  { revalidate: HOUR, tags: ['listings', 'listings-list'] }
);

export const getHomepageLatestArticles = unstable_cache(
  async () => {
    return prisma.article.findMany({
      where: { status: 'published' },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      take: 3,
      include: { category: { select: { name: true, slug: true } } },
    });
  },
  ['homepage-latest-articles'],
  { revalidate: HOUR, tags: ['articles', 'articles-list'] }
);

export const getHomepageStats = unstable_cache(
  async () => {
    return Promise.all([
      prisma.listing.count({ where: { status: 'published' } }),
      prisma.city.count({ where: { listings: { some: { status: 'published' } } } }),
      prisma.category.count({ where: { type: 'listing', listings: { some: { status: 'published' } } } }),
    ]);
  },
  ['homepage-stats'],
  { revalidate: HOUR, tags: ['listings', 'listings-list', 'cities', 'categories'] }
);

/**
 * Category tiles on the home page, in this order. The second value is the place
 * whose photo is used; if it is gone, the newest place with a photo steps in.
 */
const HOMEPAGE_CATEGORIES: Array<[category: string, photoOf: string]> = [
  ['restoran', 'literica-resto-cafe'],
  ['cafe', 'loko-cafe-malioboro'],
  ['rumah-makan', 'warun-bu-miati'],
  ['warung-makan', ''],
  ['kedai-kopi', 'simetri-coffee-roaster'],
  ['seafood', 'wiro-sableng-garden'],
  ['bakso', 'istana-bakwan-malang-arema-jaya'],
  ['mie-ayam', 'mie-ayam-pakde-min-blok-m'],
  // Only on /kategori, where three tiles make a row; the home page shows eight.
  ['nasi-goreng', 'nasi-goreng-jakarta-mas-idoy'],
];

export const getHomepageCategories = unstable_cache(
  async () => {
    const tiles = await Promise.all(
      HOMEPAGE_CATEGORIES.map(async ([slug, photoOf]) => {
        const withPhoto = { status: 'published', category: { slug }, featuredImageUrl: { not: null } };
        const select = { featuredImageUrl: true };
        const [category, chosen] = await Promise.all([
          prisma.category.findFirst({
            where: { slug, type: 'listing', listings: { some: { status: 'published' } } },
            select: { name: true, slug: true, description: true },
          }),
          prisma.listing.findFirst({ where: { ...withPhoto, slug: photoOf }, select }),
        ]);
        if (!category) return null;
        const place =
          chosen ??
          (await prisma.listing.findFirst({
            where: withPhoto,
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            select,
          }));
        return { ...category, image: place?.featuredImageUrl ?? null };
      }),
    );
    return tiles.filter((t) => t !== null);
  },
  ['homepage-category-tiles-v2'],
  { revalidate: HOUR, tags: ['categories', 'listings', 'listings-list'] }
);

/** The biggest cities; the first four come with places to show in the tabs. */
export const getHomepageCities = unstable_cache(
  async () => {
    const cities = await prisma.city.findMany({
      where: { listings: { some: { status: 'published' } } },
      orderBy: { listings: { _count: 'desc' } },
      take: 12,
      select: { id: true, name: true, slug: true },
    });
    const places = await Promise.all(
      cities.slice(0, 4).map((c) =>
        prisma.listing.findMany({
          where: { status: 'published', cityId: c.id, featuredImageUrl: { not: null } },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: 6,
          include: CARD_INCLUDE,
        }),
      ),
    );
    return cities.map((c, i) => ({ name: c.name, slug: c.slug, places: places[i] ?? [] }));
  },
  ['homepage-cities'],
  { revalidate: HOUR, tags: ['cities', 'listings', 'listings-list'] }
);

/** Places whose own photo opens the home page. Unpublished ones are skipped. */
const HERO_SLUGS = ['warung-indonesia', 'de-grote-cafe-2', 'jetski-cafe-2'];

export const getHomepageHero = unstable_cache(
  async () => {
    const places = await prisma.listing.findMany({
      where: { slug: { in: HERO_SLUGS }, status: 'published', featuredImageUrl: { not: null } },
      select: {
        name: true, slug: true, featuredImageUrl: true, isFeatured: true,
        city: { select: { name: true } },
      },
    });
    return HERO_SLUGS.map((s) => places.find((p) => p.slug === s)).filter((p) => p !== undefined);
  },
  ['homepage-hero-three'],
  { revalidate: HOUR, tags: ['listings', 'listings-list'] }
);

export type CityCategoryPair = {
  cityId: string;
  citySlug: string;
  cityName: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  count: number;
  /** ISO date of the most recently updated listing in the pair. */
  lastUpdated: string | null;
};

export const listCityCategoryPairs = unstable_cache(
  async (minListings = 3): Promise<CityCategoryPair[]> => {
    const [grouped, cities, categories] = await Promise.all([
      prisma.listing.groupBy({
        by: ['cityId', 'categoryId'],
        where: {
          status: 'published',
          cityId: { not: null },
          categoryId: { not: null },
        },
        _count: { _all: true },
        _max: { updatedAt: true },
      }),
      prisma.city.findMany({ select: { id: true, slug: true, name: true } }),
      prisma.category.findMany({
        where: { type: 'listing' },
        select: { id: true, slug: true, name: true },
      }),
    ]);

    const cityById = new Map(cities.map((c) => [c.id, c]));
    const catById = new Map(categories.map((c) => [c.id, c]));

    const pairs: CityCategoryPair[] = [];
    for (const g of grouped) {
      if (!g.cityId || !g.categoryId || g._count._all < minListings) continue;
      const city = cityById.get(g.cityId);
      const cat = catById.get(g.categoryId);
      if (!city || !cat || cat.slug === 'halaman') continue;
      pairs.push({
        cityId: city.id,
        citySlug: city.slug,
        cityName: city.name,
        categoryId: cat.id,
        categorySlug: cat.slug,
        categoryName: cat.name,
        count: g._count._all,
        lastUpdated: g._max.updatedAt?.toISOString() ?? null,
      });
    }
    return pairs.sort((a, b) => b.count - a.count);
  },
  ['city-category-pairs'],
  { revalidate: HOUR, tags: ['listings', 'listings-list', 'cities', 'categories'] },
);

export async function listCityPopularCategories(cityId: string, limit = 12) {
  const pairs = await listCityCategoryPairs(3);
  return pairs
    .filter((p) => p.cityId === cityId)
    .slice(0, limit)
    .map((p) => ({
      id: p.categoryId,
      slug: p.categorySlug,
      name: p.categoryName,
      count: p.count,
    }));
}

/** Published cities, biggest first. */
export const listCitiesBySize = unstable_cache(
  async () =>
    prisma.city.findMany({
      where: { listings: { some: { status: 'published' } } },
      orderBy: [{ listings: { _count: 'desc' } }, { name: 'asc' }],
      select: { name: true, slug: true, province: true },
    }),
  ['cities-by-size'],
  { revalidate: DAY, tags: ['cities', 'listings', 'listings-list'] },
);

/** Cities at the top of /kota, with the place whose photo stands for them. */
const KOTA_BERFOTO: Array<[city: string, photoOf: string]> = [
  ['jakarta', 'seasonal-tastes-at-the-westin-jakarta'],
  ['bandung', 'nasi-mandhi-bosgil-buah-batu-bandung'],
  ['surabaya', 'bakso-cak-sis-ae'],
  ['yogyakarta', 'nuju-coffee-sagan-coffee-shop-yogyakarta'],
];

export const getCityTiles = unstable_cache(
  async () => {
    const tiles = await Promise.all(
      KOTA_BERFOTO.map(async ([slug, photoOf]) => {
        const where = { status: 'published', city: { slug }, featuredImageUrl: { not: null } };
        const select = { featuredImageUrl: true, city: { select: { name: true, slug: true } } };
        return (
          (await prisma.listing.findFirst({ where: { ...where, slug: photoOf }, select })) ??
          (await prisma.listing.findFirst({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select }))
        );
      }),
    );
    return tiles.flatMap((t) => (t?.city ? [{ ...t.city, image: t.featuredImageUrl }] : []));
  },
  ['city-tiles'],
  { revalidate: DAY, tags: ['cities', 'listings', 'listings-list'] },
);
