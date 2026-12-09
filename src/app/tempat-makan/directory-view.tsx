import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/Breadcrumb';
import { Directory } from '@/components/Directory';
import { buildMetadata } from '@/lib/seo';
import { prisma } from '@/lib/db';
import { listCategories, listCities, listFacilities, listListings } from '@/lib/queries';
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
  const [categories, cities, facilities, result] = await Promise.all([
    listCategories('listing'),
    listCities(),
    listFacilities(),
    listListings({ sort: 'latest', page, limit: DEFAULT_PAGE_SIZE }),
  ]);

  return (
    <div className="section py-8">
      <Breadcrumb items={[{ label: 'Beranda', href: '/' }, { label: 'Direktori' }]} />
      <div className="mb-6">
        <h1 className="text-3xl font-semibold text-black">Direktori Tempat Makan</h1>
        <p className="mt-1 text-black/70">
          Filter berdasarkan kota, kategori, harga, dan fasilitas untuk menyesuaikan pencarian.
        </p>
      </div>
      <Directory
        options={{
          basePath: '/tempat-makan',
          categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
          cities: cities.map((c) => ({ slug: c.slug, name: c.name })),
          facilities,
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
