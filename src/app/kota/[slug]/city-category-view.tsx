import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Directory } from '@/components/Directory';
import { AdsterraBanner } from '@/components/AdsterraBanner';
import { AdsterraNative } from '@/components/AdsterraNative';
import { DaftarPeringkat } from '@/components/DaftarPeringkat';
import { KepalaHalaman } from '@/components/KepalaHalaman';
import { TautanChip } from '@/components/TautanChip';
import { prisma } from '@/lib/db';
import {
  listCityPopularCategories,
  listFacilities,
  listListings,
} from '@/lib/queries';
import {
  DEFAULT_PAGE_SIZE,
  HOURS_IN_TITLE_CATEGORIES,
  THIN_CONTENT_THRESHOLDS,
} from '@/lib/constants';
import { provinsiKota } from '@/lib/provinsi';
import { toCardData } from '@/lib/listing-index';
import { buildMetadata, siteUrl } from '@/lib/seo';
import { breadcrumbSchema, jsonLdScript } from '@/lib/schema';
import { titleCase } from '@/lib/text';

export async function cityCategoryMetadata(
  slug: string,
  categorySlug: string,
  page = 1,
): Promise<Metadata> {
  const [city, category] = await Promise.all([
    prisma.city.findUnique({ where: { slug } }),
    prisma.category.findUnique({ where: { slug: categorySlug } }),
  ]);
  if (!city || !category) {
    return buildMetadata({ title: 'Halaman tidak ditemukan', noindex: true });
  }

  const [count, withHours, top] = await Promise.all([
    prisma.listing.count({
      where: { status: 'published', cityId: city.id, categoryId: category.id },
    }),
    HOURS_IN_TITLE_CATEGORIES.has(category.slug)
      ? prisma.listing.count({
          where: {
            status: 'published',
            cityId: city.id,
            categoryId: category.id,
            openingHours: { contains: ':' },
          },
        })
      : Promise.resolve(0),
    prisma.listing.findMany({
      where: { status: 'published', cityId: city.id, categoryId: category.id },
      orderBy: [{ isFeatured: 'desc' }, { rating: 'desc' }, { createdAt: 'desc' }],
      take: 3,
      select: { name: true },
    }),
  ]);

  const catName = titleCase(category.name);
  const countText = count.toLocaleString('id-ID');
  const sampleNames = top.map((t) => t.name).join(', ');
  const thin = count < THIN_CONTENT_THRESHOLDS.cityCategoryMinListings;

  const hoursText = withHours > 0 && withHours >= count / 2 ? ', Alamat & Jam Buka' : '';
  const title = `${catName} di ${city.name}: ${countText} Tempat${hoursText}`;
  const description = sampleNames
    ? `Daftar ${countText} tempat ${catName.toLowerCase()} di ${city.name} lengkap dengan alamat dan info kontak, termasuk ${sampleNames}.`
    : `Daftar ${countText} tempat ${catName.toLowerCase()} di ${city.name} lengkap dengan alamat dan info kontak.`;
  const basePath = `/kota/${city.slug}/${category.slug}`;

  return buildMetadata({
    title: page > 1 ? `${title} (Halaman ${page})` : title,
    description: page > 1 ? `Halaman ${page}. ${description}` : description,
    path: page > 1 ? `${basePath}/halaman/${page}` : basePath,
    noindex: thin,
  });
}

/** Page 1 leads with the top-10 list; pages 2..N only carry the grid. */
export async function CityCategoryPageView({
  slug,
  categorySlug,
  page = 1,
}: {
  slug: string;
  categorySlug: string;
  page?: number;
}) {
  const [city, category] = await Promise.all([
    prisma.city.findUnique({ where: { slug } }),
    prisma.category.findUnique({ where: { slug: categorySlug } }),
  ]);
  if (!city || !category) notFound();

  const [facilities, result, topList, otherCategories] = await Promise.all([
    listFacilities(),
    listListings({
      citySlug: slug,
      categorySlug,
      sort: 'photo',
      page,
      limit: DEFAULT_PAGE_SIZE,
    }),
    page === 1
      ? prisma.listing.findMany({
          where: { status: 'published', cityId: city.id, categoryId: category.id },
          orderBy: [{ isFeatured: 'desc' }, { rating: 'desc' }, { createdAt: 'desc' }],
          take: 10,
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            description: true,
            shortDescription: true,
            rating: true,
            priceRange: true,
            openingHours: true,
            featuredImageUrl: true,
          },
        })
      : Promise.resolve([]),
    listCityPopularCategories(city.id, 12),
  ]);

  if (result.items.length === 0) notFound();

  const catName = titleCase(category.name);
  const provinsi = provinsiKota(city);
  const countText = result.total.toLocaleString('id-ID');
  const siblingCategories = otherCategories.filter((c) => c.slug !== category.slug).slice(0, 10);

  const breadcrumbs = breadcrumbSchema([
    { name: 'Beranda', url: '/' },
    { name: 'Kota', url: '/kota' },
    { name: city.name, url: `/kota/${city.slug}` },
    { name: catName },
  ]);

  const itemListSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `${catName} di ${city.name}`,
    numberOfItems: result.total,
    itemListElement: topList.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      url: siteUrl(`/tempat-makan/${item.slug}`),
    })),
  };

  return (
    <div className="wadah pt-5">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbs) }}
      />
      {page === 1 && (
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: jsonLdScript(itemListSchema) }}
        />
      )}
      <Breadcrumb
        items={[
          { label: 'Beranda', href: '/' },
          { label: 'Kota', href: '/kota' },
          { label: city.name, href: `/kota/${city.slug}` },
          { label: catName },
        ]}
      />

      <KepalaHalaman
        label={provinsi && provinsi !== city.name ? `${city.name} · ${provinsi}` : city.name}
        title={`${catName} di ${city.name}`}
      >
        <p>
          {countText} tempat {catName.toLowerCase()} di {city.name}, lengkap dengan alamat, kontak, dan
          petanya. Cek lagi jam buka dan harganya sebelum berangkat.
        </p>
      </KepalaHalaman>

      {topList.length > 0 && (
        <section>
          <h2 className="judul-2 mb-7">
            {topList.length < result.total
              ? `${topList.length} pilihan ${catName} di ${city.name}`
              : `Daftar ${catName} di ${city.name}`}
          </h2>
          <DaftarPeringkat items={topList} />
        </section>
      )}

      <AdsterraBanner className="my-8" />

      <section className={page === 1 ? 'pt-bagian' : undefined}>
        <h2 className="judul-2 mb-6">
          Semua {catName} di {city.name}
        </h2>
        <Directory
          options={{
            basePath: `/kota/${city.slug}/${category.slug}`,
            fixed: { city: city.slug, category: category.slug },
            categories: [],
            cities: [],
            facilities,
            hideCity: true,
            hideCategory: true,
          }}
          initial={{
            items: result.items.map(toCardData),
            total: result.total,
            totalPages: result.totalPages,
          }}
          pageSize={DEFAULT_PAGE_SIZE}
          initialPage={page}
        />
      </section>

      <AdsterraNative className="my-10" />

      {siblingCategories.length > 0 && (
        <section className="pt-bagian">
          <h2 className="judul-2 mb-6">Yang lain di {city.name}</h2>
          <TautanChip
            items={[
              ...siblingCategories.map((c) => ({
                href: `/kota/${city.slug}/${c.slug}`,
                label: titleCase(c.name),
                count: c.count,
              })),
              { href: `/kota/${city.slug}`, label: `Semua kuliner di ${city.name}` },
            ]}
          />
        </section>
      )}
    </div>
  );
}
