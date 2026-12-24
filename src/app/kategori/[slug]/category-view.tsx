import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArticleCard } from '@/components/ArticleCard';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Directory } from '@/components/Directory';
import { KepalaHalaman } from '@/components/KepalaHalaman';
import { TautanChip } from '@/components/TautanChip';
import { prisma } from '@/lib/db';
import {
  getHomepageCategories,
  listCities,
  listCityCategoryPairs,
  listFacilities,
  listListings,
} from '@/lib/queries';
import { DEFAULT_PAGE_SIZE, HOURS_IN_TITLE_CATEGORIES, THIN_CONTENT_THRESHOLDS } from '@/lib/constants';
import { toCardData } from '@/lib/listing-index';
import { buildMetadata } from '@/lib/seo';
import { breadcrumbSchema, jsonLdScript } from '@/lib/schema';
import { titleCase } from '@/lib/text';



export async function categoryMetadata(slug: string, page = 1): Promise<Metadata> {
  const category = await prisma.category.findUnique({
    where: { slug },
    include: {
      _count: { select: { listings: { where: { status: 'published' } } } },
    },
  });
  if (!category) return buildMetadata({ title: 'Kategori tidak ditemukan', noindex: true });
  const thin = category._count.listings < THIN_CONTENT_THRESHOLDS.categoryMinListings;
  const count = category._count.listings.toLocaleString('id-ID');
  const title =
    category.metaTitle ||
    (HOURS_IN_TITLE_CATEGORIES.has(category.slug)
      ? `${titleCase(category.name)} di Indonesia: ${count} Tempat, Alamat & Jam Buka`
      : `Daftar ${count} ${titleCase(category.name)} di Indonesia`);
  const description =
    category.metaDescription ||
    category.description ||
    `Jelajahi tempat makan kategori ${category.name} di FoodMo.`;
  return buildMetadata({
    title: page > 1 ? `${title} (Halaman ${page})` : title,
    description: page > 1 ? `${description} Halaman ${page}.` : description,
    path: page > 1 ? `/kategori/${category.slug}/halaman/${page}` : `/kategori/${category.slug}`,
    noindex: thin,
  });
}

export async function CategoryPageView({ slug, page = 1 }: { slug: string; page?: number }) {
  const category = await prisma.category.findUnique({ where: { slug } });
  if (!category) notFound();


  const [cities, facilities, result, pairs, tiles, relatedArticles] = await Promise.all([
    listCities(),
    listFacilities(),
    listListings({ categorySlug: slug, sort: 'photo', page, limit: DEFAULT_PAGE_SIZE }),
    listCityCategoryPairs(THIN_CONTENT_THRESHOLDS.cityCategoryMinListings),
    getHomepageCategories(),
    prisma.article.findMany({
      where: { status: 'published', category: { slug } },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      take: 3,
      include: { category: { select: { name: true, slug: true } } },
    }),
  ]);


  const catName = titleCase(category.name);
  // Sorted by size, so the first few are the cities people look for most.
  const perKota = pairs.filter((p) => p.categorySlug === slug);
  const breadcrumbs = breadcrumbSchema([
    { name: 'Beranda', url: '/' },
    { name: 'Kategori', url: '/kategori' },
    { name: titleCase(category.name) },
  ]);

  return (
    <div className="wadah pt-5">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbs) }}
      />
      <Breadcrumb
        items={[
          { label: 'Beranda', href: '/' },
          { label: 'Kategori', href: '/kategori' },
          { label: titleCase(category.name) },
        ]}
      />
      <KepalaHalaman label="Kategori" title={catName}>
        {category.description && <p>{category.description}</p>}
      </KepalaHalaman>
      <Directory
        options={{
          basePath: `/kategori/${slug}`,
          fixed: { category: slug },
          categories: [],
          cities: cities.map((c) => ({ slug: c.slug, name: c.name })),
          facilities,
          hideCategory: true,
          tabKota: perKota.slice(0, 4).map((p) => ({ slug: p.citySlug, name: p.cityName })),
        }}
        initial={{
          items: result.items.map(toCardData),
          total: result.total,
          totalPages: result.totalPages,
        }}
        pageSize={DEFAULT_PAGE_SIZE}
        initialPage={page}
      />
      {perKota.length > 0 && (
        <section className="pt-bagian">
          <h2 className="judul-2 mb-6">{catName} per kota</h2>
          <TautanChip
            items={perKota.slice(0, 16).map((p) => ({
              href: `/kota/${p.citySlug}/${slug}`,
              label: p.cityName,
              count: p.count,
            }))}
          />
        </section>
      )}
      {relatedArticles.length > 0 && (
        <section className="pt-bagian">
          <h2 className="judul-2 mb-7">Bacaan soal {catName.toLowerCase()}</h2>
          <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {relatedArticles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}
      <section className="pt-bagian">
        <h2 className="judul-3 mb-4">Kategori lain</h2>
        <TautanChip
          items={[
            ...tiles
              .filter((c) => c.slug !== slug)
              .map((c) => ({ href: `/kategori/${c.slug}`, label: titleCase(c.name) })),
            { href: '/kategori', label: 'Semua kategori' },
          ]}
        />
      </section>
    </div>
  );
}
