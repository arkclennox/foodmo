import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Directory } from '@/components/Directory';
import { MapPinIcon, StarIcon } from '@/components/icons';
import { prisma } from '@/lib/db';
import { listCategories, listCityPopularCategories, listFacilities, listListings } from '@/lib/queries';
import { DEFAULT_PAGE_SIZE, PRICE_RANGE_LABEL, THIN_CONTENT_THRESHOLDS } from '@/lib/constants';
import { parseJsonObject } from '@/lib/json-fields';
import { toCardData } from '@/lib/listing-index';
import { buildMetadata, siteUrl } from '@/lib/seo';
import { breadcrumbSchema, jsonLdScript } from '@/lib/schema';
import { titleCase } from '@/lib/text';

function summarizeHours(raw: string | null): string | null {
  const parsed = parseJsonObject<Record<string, string>>(raw);
  if (!parsed) return null;
  const values = Object.values(parsed).filter(Boolean);
  if (values.length === 0) return null;
  const unique = Array.from(new Set(values));
  return unique.length === 1 ? `Setiap hari ${unique[0]}` : values[0];
}



export async function cityMetadata(slug: string, page = 1): Promise<Metadata> {
  const city = await prisma.city.findUnique({
    where: { slug },
    include: {
      _count: { select: { listings: { where: { status: 'published' } } } },
    },
  });
  if (!city) return buildMetadata({ title: 'Kota tidak ditemukan', noindex: true });
  const thin = city._count.listings < THIN_CONTENT_THRESHOLDS.cityMinListings;
  const count = city._count.listings.toLocaleString('id-ID');
  const title = city.metaTitle || `Kuliner ${city.name}: ${count} Tempat Makan & Cafe`;
  const description =
    city.metaDescription ||
    city.description ||
    `Rekomendasi tempat makan, cafe, dan warung di ${city.name}.`;
  return buildMetadata({
    title: page > 1 ? `${title} (Halaman ${page})` : title,
    description: page > 1 ? `${description} Halaman ${page}.` : description,
    path: page > 1 ? `/kota/${city.slug}/halaman/${page}` : `/kota/${city.slug}`,
    noindex: thin,
  });
}

export async function CityPageView({ slug, page = 1 }: { slug: string; page?: number }) {
  const city = await prisma.city.findUnique({ where: { slug } });
  if (!city) notFound();


  const [categories, facilities, result, popularCategories, topList] = await Promise.all([
    listCategories('listing'),
    listFacilities(),
    listListings({ citySlug: slug, sort: 'latest', page, limit: DEFAULT_PAGE_SIZE }),
    listCityPopularCategories(city.id, 12),
    page === 1
      ? prisma.listing.findMany({
          where: { status: 'published', cityId: city.id },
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
            category: { select: { name: true, slug: true } },
          },
        })
      : Promise.resolve([]),
  ]);


  const breadcrumbs = breadcrumbSchema([
    { name: 'Beranda', url: '/' },
    { name: 'Kota', url: '/kota' },
    { name: city.name },
  ]);
  const showTopList = page === 1 && result.total >= THIN_CONTENT_THRESHOLDS.cityMinListings && topList.length > 0;
  const itemListSchema = showTopList
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Kuliner ${city.name}`,
        numberOfItems: result.total,
        itemListElement: topList.map((item, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: item.name,
          url: siteUrl(`/tempat-makan/${item.slug}`),
        })),
      }
    : null;

  return (
    <div className="section py-8">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbs) }}
      />
      {itemListSchema && (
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
          { label: city.name },
        ]}
      />
      <header className="mb-6">
        <h1 className="text-3xl font-semibold text-black">
          Kuliner {city.name}
          {city.province ? `, ${city.province}` : ''}
        </h1>
        <p className="mt-2 max-w-3xl text-black/70">
          {city.description ||
            `Menampilkan ${result.total.toLocaleString('id-ID')} tempat makan, cafe, dan warung di ${city.name} lengkap dengan alamat dan kontak. Cek ulang jam operasional dan harga sebelum berkunjung.`}
        </p>
      </header>
      {popularCategories.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-2 text-sm font-semibold text-black">
            Kategori populer di {city.name}
          </h2>
          <div className="flex flex-wrap gap-2">
            {popularCategories.map((c) => (
              <Link prefetch={false}
                key={c.slug}
                href={`/kota/${slug}/${c.slug}`}
                className="badge-outline hover:border-navy hover:text-navy"
              >
                {titleCase(c.name)} ({c.count})
              </Link>
            ))}
          </div>
        </section>
      )}
      {showTopList && (
        <section className="mb-10">
          <h2 className="mb-4 text-xl font-semibold text-black">
            {topList.length < result.total
              ? `${topList.length} Pilihan Tempat Makan di ${city.name}`
              : `Daftar Tempat Makan di ${city.name}`}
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
                .slice(0, 160);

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
                      {item.category && (
                        <span className="badge">{titleCase(item.category.name)}</span>
                      )}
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
                      {summary.length >= 160 ? '…' : ''}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
      <Directory
        options={{
          basePath: `/kota/${slug}`,
          fixed: { city: slug },
          categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
          cities: [],
          facilities,
          hideCity: true,
        }}
        initial={{
          items: result.items.map(toCardData),
          total: result.total,
          totalPages: result.totalPages,
        }}
        pageSize={DEFAULT_PAGE_SIZE}
        initialPage={page}
      />
    </div>
  );
}
