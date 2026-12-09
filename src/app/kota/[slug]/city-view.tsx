import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Directory } from '@/components/Directory';
import { prisma } from '@/lib/db';
import { listCategories, listFacilities, listListings } from '@/lib/queries';
import { DEFAULT_PAGE_SIZE, THIN_CONTENT_THRESHOLDS } from '@/lib/constants';
import { toCardData } from '@/lib/listing-index';
import { buildMetadata } from '@/lib/seo';
import { breadcrumbSchema, jsonLdScript } from '@/lib/schema';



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


  const [categories, facilities, result, popularCategories] = await Promise.all([
    listCategories('listing'),
    listFacilities(),
    listListings({ citySlug: slug, sort: 'latest', page, limit: DEFAULT_PAGE_SIZE }),
    prisma.category.findMany({ where: { type: 'listing' }, take: 8, orderBy: { name: 'asc' } }),
  ]);


  const breadcrumbs = breadcrumbSchema([
    { name: 'Beranda', url: '/' },
    { name: 'Kota', url: '/kota' },
    { name: city.name },
  ]);

  return (
    <div className="section py-8">
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbs) }}
      />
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
        {city.description && (
          <p className="mt-2 max-w-3xl text-black/70">{city.description}</p>
        )}
      </header>
      <section className="mb-6">
        <h2 className="mb-2 text-sm font-semibold text-black">
          Kategori populer di {city.name}
        </h2>
        <div className="flex flex-wrap gap-2">
          {popularCategories.map((c) => (
            <Link prefetch={false}
              key={c.slug}
              href={`/kategori/${c.slug}?city=${slug}`}
              className="badge-outline hover:border-navy hover:text-navy"
            >
              {c.name}
            </Link>
          ))}
        </div>
      </section>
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
