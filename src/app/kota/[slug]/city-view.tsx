import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Directory } from '@/components/Directory';
import { DaftarPeringkat } from '@/components/DaftarPeringkat';
import { KepalaHalaman } from '@/components/KepalaHalaman';
import { prisma } from '@/lib/db';
import {
  listCategories,
  listCitiesBySize,
  listCityPopularCategories,
  listFacilities,
  listListings,
} from '@/lib/queries';
import { DEFAULT_PAGE_SIZE, THIN_CONTENT_THRESHOLDS } from '@/lib/constants';
import { kotaSekitar, provinsiKota } from '@/lib/provinsi';
import { toCardData } from '@/lib/listing-index';
import { buildMetadata, siteUrl } from '@/lib/seo';
import { breadcrumbSchema, jsonLdScript } from '@/lib/schema';
import { titleCase } from '@/lib/text';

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


  const [categories, facilities, result, popularCategories, semuaKota, topList] = await Promise.all([
    listCategories('listing'),
    listFacilities(),
    listListings({ citySlug: slug, sort: 'photo', page, limit: DEFAULT_PAGE_SIZE }),
    listCityPopularCategories(city.id, 12),
    listCitiesBySize(),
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
            featuredImageUrl: true,
            category: { select: { name: true, slug: true } },
          },
        })
      : Promise.resolve([]),
  ]);


  const provinsi = provinsiKota(city);
  const sekitar = kotaSekitar(city, semuaKota);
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
    <div className="wadah pt-5">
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
      <KepalaHalaman label={provinsi ? `Kota · ${provinsi}` : 'Kota'} title={`Makan di ${city.name}`}>
        <p>
          {city.description ||
            `${result.total.toLocaleString('id-ID')} tempat makan di ${city.name}, lengkap dengan alamat dan kontaknya. Cek lagi jam buka dan harganya sebelum berangkat.`}
        </p>
      </KepalaHalaman>
      {popularCategories.length > 0 && (
        <section className="mb-12 border-b border-garis">
          <h2 className="sr-only">Kategori populer di {city.name}</h2>
          <div className="-mx-5 flex gap-x-[26px] overflow-x-auto px-5 [scrollbar-width:none]">
            <Link
              prefetch={false}
              href={`/kota/${slug}`}
              aria-current="page"
              className="flex h-[46px] flex-none items-center border-b-2 border-aksen font-medium"
            >
              Semua
            </Link>
            {popularCategories.map((c) => (
              <Link
                prefetch={false}
                key={c.slug}
                href={`/kota/${slug}/${c.slug}`}
                className="flex h-[46px] flex-none items-center border-b-2 border-transparent font-medium text-redup transition-colors hover:text-navy"
              >
                {titleCase(c.name)}
              </Link>
            ))}
          </div>
        </section>
      )}
      {showTopList && (
        <section className="mb-bagian">
          <h2 className="judul-2 mb-7">
            {topList.length < result.total
              ? `${topList.length} pilihan di ${city.name}`
              : `Daftar tempat makan di ${city.name}`}
          </h2>
          <DaftarPeringkat items={topList} />
        </section>
      )}
      <h2 className="judul-2 mb-6">Semua tempat di {city.name}</h2>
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
      {sekitar && sekitar.kota.length > 0 && (
        <section className="mt-bagian bg-lembut p-[clamp(28px,4vw,56px)]">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <h2 className="judul-2">{sekitar.judul}</h2>
            <Link prefetch={false} href="/kota" className="tombol-tautan">
              Semua kota
            </Link>
          </div>
          <ul className="mt-7 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {sekitar.kota.map((c) => (
              <li key={c.slug} className="min-w-0 border-t border-navy">
                <Link
                  prefetch={false}
                  href={`/kota/${c.slug}`}
                  className="block break-words pb-1 pt-3.5 font-judul text-[clamp(21px,2vw,25px)] font-semibold leading-tight transition-colors hover:text-aksen"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
