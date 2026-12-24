import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb';
import { KepalaHalaman } from '@/components/KepalaHalaman';
import { prisma } from '@/lib/db';
import { getHomepageCategories, listCitiesBySize } from '@/lib/queries';
import { buildMetadata } from '@/lib/seo';
import { titleCase } from '@/lib/text';
import { unstable_cache } from 'next/cache';

export const revalidate = 86400; // 1 hari

export const metadata: Metadata = buildMetadata({
  title: 'Jelajahi Berdasarkan Kategori',
  description:
    'Telusuri tempat makan di Indonesia berdasarkan kategori — restoran, cafe, warung makan, bakso, mie ayam, kopi, dan banyak lagi.',
  path: '/kategori',
});

const getCategoriesWithCount = unstable_cache(
  async () => {
    return prisma.category.findMany({
      where: { type: 'listing', listings: { some: { status: 'published' } } },
      include: {
        _count: { select: { listings: { where: { status: 'published' } } } },
      },
      orderBy: { name: 'asc' },
    });
  },
  ['kategori-index'],
  { revalidate: 86400, tags: ['categories', 'listings', 'listings-list'] },
);

const PILIH =
  'max-w-full cursor-pointer [field-sizing:content] truncate border-0 border-b-[3px] border-aksen bg-navy p-0 font-judul font-semibold text-white focus-visible:outline-white';

export default async function KategoriIndexPage() {
  const [categories, tiles, cities] = await Promise.all([
    getCategoriesWithCount(),
    getHomepageCategories(),
    listCitiesBySize(),
  ]);

  return (
    <>
      <div className="wadah pt-5">
        <Breadcrumb items={[{ label: 'Beranda', href: '/' }, { label: 'Kategori' }]} />
        <KepalaHalaman
          label={`Kategori · ${categories.length.toLocaleString('id-ID')} pilihan`}
          title="Lagi pengin makan apa?"
        >
          <p>Mulai dari jenis tempat atau makanannya. Kotanya bisa dipilih belakangan.</p>
        </KepalaHalaman>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-y-10 lg:grid-cols-3">
          {tiles.map((c, i) => (
            <Link prefetch={false} key={c.slug} href={`/kategori/${c.slug}`} className="group min-w-0 max-lg:[&:nth-child(9)]:hidden">
              <div className="relative aspect-[4/3] overflow-hidden bg-chip">
                {c.image && (
                  <Image
                    src={c.image}
                    alt=""
                    fill
                    sizes="(max-width: 1024px) 50vw, 430px"
                    className="object-cover"
                    priority={i === 0}
                  />
                )}
              </div>
              <span className="mt-3 block font-judul text-[clamp(23px,2.56vw,33px)] font-semibold leading-tight transition-colors group-hover:text-aksen">
                {titleCase(c.name)}
              </span>
              {c.description && (
                <span className="mt-1 line-clamp-2 text-[15px] text-redup md:text-base">{c.description}</span>
              )}
            </Link>
          ))}
        </div>
      </div>

      <section className="wadah pt-bagian">
        <form action="/tempat-makan" method="get" className="bg-navy px-[clamp(24px,5vw,72px)] py-[clamp(32px,6vw,88px)] text-white">
          <h2 className="sr-only">Cari kategori di kotamu</h2>
          <div className="flex flex-wrap items-baseline gap-x-[0.25em] gap-y-2 font-judul text-[clamp(40px,7.56vw,106px)] font-semibold leading-[1.15] tracking-[-0.015em]">
            <span>Cari</span>
            <select name="category" aria-label="Kategori" defaultValue="bakso" className={PILIH}>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug} className="font-sans text-base">
                  {titleCase(c.name)}
                </option>
              ))}
            </select>
            <span>di</span>
            <select name="city" aria-label="Kota" defaultValue="jakarta" className={PILIH}>
              {cities.map((c) => (
                <option key={c.slug} value={c.slug} className="font-sans text-base">
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="tombol-utama mt-9 focus-visible:outline-white">
            Lihat tempatnya
          </button>
        </form>
      </section>

      <section className="wadah pt-bagian">
        <h2 className="judul-2 mb-7">Semua kategori</h2>
        <ul className="grid grid-cols-2 gap-x-5 md:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <li key={c.slug} className="min-w-0 border-t border-garis">
              <Link
                prefetch={false}
                href={`/kategori/${c.slug}`}
                className="group flex min-h-[52px] items-baseline justify-between gap-3 py-3.5"
              >
                <span className="min-w-0 break-words font-medium transition-colors group-hover:text-aksen">
                  {titleCase(c.name)}
                </span>
                <span className="text-sm text-redup">
                  {c._count.listings.toLocaleString('id-ID')}
                  <span className="sr-only"> tempat makan</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
