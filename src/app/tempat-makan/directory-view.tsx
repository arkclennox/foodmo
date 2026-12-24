import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Directory } from '@/components/Directory';
import { buildMetadata } from '@/lib/seo';
import { prisma } from '@/lib/db';
import { getHomepageCities, listCategories, listCities, listFacilities, listListings } from '@/lib/queries';
import { DEFAULT_PAGE_SIZE } from '@/lib/constants';
import { toCardData } from '@/lib/listing-index';

export async function directoryMetadata(page = 1): Promise<Metadata> {
  const total = await prisma.listing.count({ where: { status: 'published' } });
  const title = `Direktori Tempat Makan: ${total.toLocaleString('id-ID')} Restoran, Cafe & Warung`;
  const description =
    'Jelajahi direktori restoran, cafe, dan warung makan di seluruh Indonesia — filter berdasarkan kota, kategori, harga, dan fasilitas.';
  return buildMetadata({
    title: page > 1 ? `${title} (Halaman ${page})` : title,
    description: page > 1 ? `${description} Halaman ${page}.` : description,
    path: page > 1 ? `/tempat-makan/halaman/${page}` : '/tempat-makan',
  });
}

export async function DirectoryPageView({ page = 1 }: { page?: number }) {
  const [categories, cities, facilities, result, popularCities] = await Promise.all([
    listCategories('listing'),
    listCities(),
    listFacilities(),
    listListings({ sort: 'photo', page, limit: DEFAULT_PAGE_SIZE }),
    getHomepageCities(),
  ]);

  return (
    <div className="wadah pb-24 pt-5">
      <Breadcrumb items={[{ label: 'Beranda', href: '/' }, { label: 'Jelajah' }]} />
      <Directory
        options={{
          basePath: '/tempat-makan',
          categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
          cities: cities.map((c) => ({ slug: c.slug, name: c.name })),
          facilities,
          heading: {
            label: `Jelajah · ${result.total.toLocaleString('id-ID')} tempat makan`,
            title: 'Mau makan di mana?',
          },
          kebutuhan: true,
          tabKota: popularCities.slice(0, 4).map((c) => ({ slug: c.slug, name: c.name })),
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
