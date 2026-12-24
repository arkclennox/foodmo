import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb';
import { prisma } from '@/lib/db';
import { buildMetadata } from '@/lib/seo';
import { unstable_cache } from 'next/cache';

export const revalidate = 86400; // 1 hari

export const metadata: Metadata = buildMetadata({
  title: 'Peta Situs',
  description:
    'Daftar lengkap halaman penting di FoodMo — kota, kategori, artikel, dan halaman trust seperti kebijakan privasi & pedoman editorial.',
  path: '/peta-situs',
});

const getSitemapData = unstable_cache(
  async () => {
    const [cities, categories, latestArticles, featuredListings] = await Promise.all([
      prisma.city.findMany({
        where: { listings: { some: { status: 'published' } } },
        select: { name: true, slug: true },
        orderBy: { name: 'asc' },
      }),
      prisma.category.findMany({
        where: { type: 'listing', listings: { some: { status: 'published' } } },
        select: { name: true, slug: true },
        orderBy: { name: 'asc' },
      }),
      prisma.article.findMany({
        where: { status: 'published' },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        take: 30,
        select: { title: true, slug: true },
      }),
      prisma.listing.findMany({
        where: { status: 'published', isFeatured: true },
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: { name: true, slug: true },
      }),
    ]);
    return { cities, categories, latestArticles, featuredListings };
  },
  ['peta-situs-data'],
  { revalidate: 86400, tags: ['cities', 'categories', 'listings', 'articles', 'listings-list', 'articles-list'] },
);

export default async function PetaSitusPage() {
  const { cities, categories, latestArticles, featuredListings } = await getSitemapData();

  return (
    <div className="wadah pt-5">
      <Breadcrumb items={[{ label: 'Beranda', href: '/' }, { label: 'Peta Situs' }]} />
      <header className="pb-12 pt-3">
        <h1 className="judul-1">Peta Situs</h1>
        <p className="mt-5 max-w-[640px] text-lg text-redup">
          Daftar halaman penting di FoodMo. Untuk peta situs XML mesin pencari, lihat{' '}
          <a href="/sitemap.xml" className="underline underline-offset-4 hover:text-aksen">
            /sitemap.xml
          </a>
          .
        </p>
      </header>

      <div className="grid gap-x-16 gap-y-14 lg:grid-cols-2">
        <section>
          <h2 className="judul-3 mb-3 border-b border-garis pb-3">Halaman Utama</h2>
          <ul className="text-base">
            <li>
              <Link prefetch={false} href="/" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Beranda
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/tempat-makan" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Direktori Tempat Makan
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/kota" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Jelajahi Kota
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/kategori" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Jelajahi Kategori
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/blog" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Blog Kuliner
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/untuk-restoran" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Untuk Restoran
              </Link>
            </li>
          </ul>
        </section>

        <section>
          <h2 className="judul-3 mb-3 border-b border-garis pb-3">Tentang & Kebijakan</h2>
          <ul className="text-base">
            <li>
              <Link prefetch={false} href="/about" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Tentang FoodMo
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/contact" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Kontak
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/editorial" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Pedoman Editorial
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/koreksi-data" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Kebijakan Koreksi Data
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/disclaimer" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Disclaimer
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/privacy-policy" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Kebijakan Privasi
              </Link>
            </li>
            <li>
              <Link prefetch={false} href="/terms-of-service" className="inline-block py-1.5 transition-colors hover:text-aksen">
                Syarat &amp; Ketentuan
              </Link>
            </li>
          </ul>
        </section>

        <section>
          <h2 className="judul-3 mb-3 border-b border-garis pb-3">
            Kota ({cities.length})
          </h2>
          {cities.length === 0 ? (
            <p className="text-redup">Belum ada kota dengan listing aktif.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 text-base sm:grid-cols-3">
              {cities.map((c) => (
                <li key={c.slug}>
                  <Link prefetch={false} href={`/kota/${c.slug}`} className="inline-block py-1.5 transition-colors hover:text-aksen">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="judul-3 mb-3 border-b border-garis pb-3">
            Kategori ({categories.length})
          </h2>
          {categories.length === 0 ? (
            <p className="text-redup">Belum ada kategori dengan listing aktif.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 text-base sm:grid-cols-3">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link prefetch={false} href={`/kategori/${c.slug}`} className="inline-block py-1.5 transition-colors hover:text-aksen">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="judul-3 mb-3 border-b border-garis pb-3">Tempat Makan Pilihan</h2>
          {featuredListings.length === 0 ? (
            <p className="text-redup">Belum ada tempat makan pilihan.</p>
          ) : (
            <ul className="text-base">
              {featuredListings.map((l) => (
                <li key={l.slug}>
                  <Link prefetch={false}
                    href={`/tempat-makan/${l.slug}`}
                    className="inline-block py-1.5 transition-colors hover:text-aksen"
                  >
                    {l.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 font-medium underline underline-offset-4">
            <Link prefetch={false} href="/tempat-makan" className="inline-block py-1.5 transition-colors hover:text-aksen">
              Lihat semua tempat makan
            </Link>
          </p>
        </section>

        <section>
          <h2 className="judul-3 mb-3 border-b border-garis pb-3">Artikel Terbaru</h2>
          {latestArticles.length === 0 ? (
            <p className="text-redup">Belum ada artikel.</p>
          ) : (
            <ul className="text-base">
              {latestArticles.map((a) => (
                <li key={a.slug}>
                  <Link prefetch={false} href={`/blog/${a.slug}`} className="inline-block py-1.5 transition-colors hover:text-aksen">
                    {a.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 font-medium underline underline-offset-4">
            <Link prefetch={false} href="/blog" className="inline-block py-1.5 transition-colors hover:text-aksen">
              Lihat semua artikel
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
