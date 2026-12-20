import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Directory } from '@/components/Directory';
import { AdsterraBanner } from '@/components/AdsterraBanner';
import { AdsterraNative } from '@/components/AdsterraNative';
import { MapPinIcon, StarIcon } from '@/components/icons';
import { prisma } from '@/lib/db';
import {
  listCityCategoryPairs,
  listCityPopularCategories,
  listFacilities,
  listListings,
} from '@/lib/queries';
import {
  DEFAULT_PAGE_SIZE,
  PRICE_RANGE_LABEL,
  THIN_CONTENT_THRESHOLDS,
} from '@/lib/constants';
import { parseJsonObject } from '@/lib/json-fields';
import { toCardData } from '@/lib/listing-index';
import { buildMetadata, siteUrl } from '@/lib/seo';
import { breadcrumbSchema, jsonLdScript } from '@/lib/schema';
import { titleCase } from '@/lib/text';

export const revalidate = 3600;
export const dynamicParams = false;

type Params = { slug: string; category: string };

export async function generateStaticParams(): Promise<Params[]> {
  if (process.env.SKIP_PUBLIC_SSG === '1') return [];
  const pairs = await listCityCategoryPairs(THIN_CONTENT_THRESHOLDS.cityCategoryMinListings);
  return pairs.map((p) => ({ slug: p.citySlug, category: p.categorySlug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug, category: categorySlug } = await params;
  const [city, category] = await Promise.all([
    prisma.city.findUnique({ where: { slug } }),
    prisma.category.findUnique({ where: { slug: categorySlug } }),
  ]);
  if (!city || !category) {
    return buildMetadata({ title: 'Halaman tidak ditemukan', noindex: true });
  }

  const [count, top] = await Promise.all([
    prisma.listing.count({
      where: { status: 'published', cityId: city.id, categoryId: category.id },
    }),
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

  return buildMetadata({
    title: `${catName} di ${city.name}: ${countText} Tempat`,
    description: sampleNames
      ? `Daftar ${countText} tempat ${catName.toLowerCase()} di ${city.name} lengkap dengan alamat dan info kontak, termasuk ${sampleNames}.`
      : `Daftar ${countText} tempat ${catName.toLowerCase()} di ${city.name} lengkap dengan alamat dan info kontak.`,
    path: `/kota/${city.slug}/${category.slug}`,
    noindex: thin,
  });
}

function summarizeHours(raw: string | null): string | null {
  const parsed = parseJsonObject<Record<string, string>>(raw);
  if (!parsed) return null;
  const values = Object.values(parsed).filter(Boolean);
  if (values.length === 0) return null;
  const unique = Array.from(new Set(values));
  return unique.length === 1 ? `Setiap hari ${unique[0]}` : values[0];
}

export default async function CityCategoryPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug, category: categorySlug } = await params;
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
      sort: 'rating',
      page: 1,
      limit: DEFAULT_PAGE_SIZE,
    }),
    prisma.listing.findMany({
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
        phone: true,
      },
    }),
    listCityPopularCategories(city.id, 12),
  ]);

  if (result.total === 0) notFound();

  const catName = titleCase(category.name);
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
    <div className="section py-8">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbs) }}
      />
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdScript(itemListSchema) }}
      />
      <Breadcrumb
        items={[
          { label: 'Beranda', href: '/' },
          { label: 'Kota', href: '/kota' },
          { label: city.name, href: `/kota/${city.slug}` },
          { label: catName },
        ]}
      />

      <header className="mb-8">
        <h1 className="text-3xl font-semibold text-black sm:text-4xl">
          {catName} di {city.name}
          {city.province ? `, ${city.province}` : ''}
        </h1>
        <p className="mt-2 max-w-3xl text-black/70">
          Menampilkan {countText} tempat {catName.toLowerCase()} di {city.name} lengkap dengan
          alamat, kontak, dan peta lokasi. Cek ulang jam operasional dan harga langsung ke pemilik
          sebelum berkunjung.
        </p>
      </header>

      {topList.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-xl font-semibold text-black">
            {topList.length < result.total
              ? `${topList.length} Pilihan ${catName} di ${city.name}`
              : `Daftar ${catName} di ${city.name}`}
          </h2>
          <ol className="space-y-4">
            {topList.map((item, idx) => {
              const hoursText = summarizeHours(item.openingHours);
              const priceLabel = item.priceRange
                ? PRICE_RANGE_LABEL[item.priceRange] ?? item.priceRange
                : null;
              const summary = (item.shortDescription || item.description || '')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 180);

              return (
                <li key={item.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-lg font-semibold text-black">
                      <Link
                        prefetch={false}
                        href={`/tempat-makan/${item.slug}`}
                        className="hover:text-navy hover:underline"
                      >
                        {idx + 1}. {item.name}
                      </Link>
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      {item.rating > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-navy px-2.5 py-0.5 text-xs font-medium text-white">
                          <StarIcon className="h-3 w-3 fill-current" />
                          {item.rating.toFixed(1)}
                        </span>
                      )}
                      {priceLabel && <span className="badge-outline">Harga: {priceLabel}</span>}
                    </div>
                  </div>
                  <div className="mt-2 flex items-start gap-2 text-sm text-black/70">
                    <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-navy" />
                    <span>{item.address}</span>
                  </div>
                  {(hoursText || item.phone) && (
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-black/60">
                      {hoursText && <span>Jam buka: {hoursText}</span>}
                      {item.phone && <span>Telepon: {item.phone}</span>}
                    </div>
                  )}
                  {summary && (
                    <p className="mt-2 text-sm text-black/75">
                      {summary}
                      {summary.length >= 180 ? '…' : ''}
                    </p>
                  )}
                  <div className="mt-3">
                    <Link
                      prefetch={false}
                      href={`/tempat-makan/${item.slug}`}
                      className="text-sm font-medium text-navy hover:underline"
                    >
                      Lihat detail & peta →
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <AdsterraBanner className="my-8" />

      <section className="mb-10">
        <h2 className="mb-4 text-xl font-semibold text-black">
          Semua {catName} di {city.name} ({countText})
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
          initialPage={1}
        />
      </section>

      <AdsterraNative className="my-10" />

      {siblingCategories.length > 0 && (
        <section className="mt-10 border-t border-border pt-8">
          <h2 className="mb-3 text-lg font-semibold text-black">
            Kategori kuliner lainnya di {city.name}
          </h2>
          <div className="flex flex-wrap gap-2">
            {siblingCategories.map((c) => (
              <Link
                prefetch={false}
                key={c.slug}
                href={`/kota/${city.slug}/${c.slug}`}
                className="badge-outline hover:border-navy hover:text-navy"
              >
                {titleCase(c.name)} ({c.count})
              </Link>
            ))}
            <Link
              prefetch={false}
              href={`/kota/${city.slug}`}
              className="badge hover:opacity-90"
            >
              Semua kuliner di {city.name} →
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
