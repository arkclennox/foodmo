import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { siteUrl } from '@/lib/seo';
import { ArticleCard } from '@/components/ArticleCard';
import { SearchBar, CategoryQuickLinks } from '@/components/SearchBar';
import { CTASection } from '@/components/CTASection';
import { FotoPeta } from '@/components/FotoPeta';
import { KotaTabs } from '@/components/KotaTabs';
import { PRICE_RANGE_LABEL } from '@/lib/constants';
import { KEBUTUHAN, kebutuhanHref } from '@/lib/kebutuhan';
import { toCardData } from '@/lib/listing-index';
import {
  getHomepageCategories,
  getHomepageCities,
  getHomepageFeaturedListings,
  getHomepageHero,
  getHomepageLatestArticles,
  getHomepageStats,
  listCities,
} from '@/lib/queries';

export const metadata: Metadata = {
  alternates: { canonical: siteUrl('/') },
};

export const revalidate = 3600; // 1 jam; listing/artikel baru juga memicu revalidate on-demand

const angka = (n: number) => n.toLocaleString('id-ID');

function JudulBagian({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <p className="label-kecil mb-2.5">{label}</p>
      <h2 className="judul-2">{children}</h2>
    </div>
  );
}

const LANGKAH = [
  { judul: 'Pilih tempat', teks: 'Saring dari kategori, kota, dan harga. Kalau titiknya ada, cek langsung di peta.' },
  { judul: 'Hubungi tempatnya', teks: 'Banyak tempat mencantumkan WhatsApp atau telepon. Tanya menu, jam buka, atau pesan meja.' },
  { judul: 'Datang, duduk, santap', teks: 'Sudah dapat jawaban? Tinggal berangkat.' },
];

export default async function HomePage() {
  const [hero, categories, featured, cityTabs, latestArticles, stats, cities] = await Promise.all([
    getHomepageHero(),
    getHomepageCategories(),
    getHomepageFeaturedListings(),
    getHomepageCities(),
    getHomepageLatestArticles(),
    getHomepageStats(),
    listCities(),
  ]);
  const [listingCount, cityCount, categoryCount] = stats;
  const [utama, ...lainnya] = featured.map(toCardData);
  const tabs = cityTabs
    .filter((c) => c.places.length > 0)
    .map((c) => ({ ...c, places: c.places.map(toCardData) }));
  const kotaLain = cityTabs.filter((c) => c.places.length === 0);

  // Sections can be missing, so they are numbered as they appear.
  let nomor = 0;
  const label = (nama: string) => `${String(++nomor).padStart(2, '0')} · ${nama}`;

  return (
    <>
      <section className="wadah pt-[clamp(40px,5.5vw,80px)]">
        <p className="label-kecil mb-5">Direktori kuliner Indonesia</p>
        <div className="flex flex-col justify-between gap-x-14 gap-y-6 lg:flex-row lg:items-end">
          <h1 className="font-judul text-beranda font-semibold">
            Makan di mana? <br className="hidden sm:block" />
            Foodmo tahu.
          </h1>
          <p className="mb-1.5 max-w-[400px] text-lg leading-[1.55] text-redup">
            Restoran, kafe, dan warung makan di {angka(cityCount)} kota dan kabupaten di Indonesia.
            Cek petanya, lihat kontaknya, lalu berangkat.
          </p>
        </div>
        <div className="mt-10">
          <SearchBar cities={cities.map((c) => ({ slug: c.slug, name: c.name }))} />
          <CategoryQuickLinks />
        </div>
        {hero.length > 0 && (
          <div className="mt-9 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-[2.5fr,1fr,1fr]">
            {hero.map((p, i) => (
              <Link
                prefetch={false}
                key={p.slug}
                href={`/tempat-makan/${p.slug}`}
                className={`group min-w-0 ${i === 0 ? 'col-span-2 md:col-span-1' : ''}`}
              >
                <div
                  className={`relative overflow-hidden bg-chip ${
                    i === 0 ? 'h-[clamp(280px,36vw,520px)]' : 'h-[clamp(200px,36vw,520px)]'
                  }`}
                >
                  <Image
                    src={p.featuredImageUrl ?? ''}
                    alt={p.name}
                    fill
                    sizes={i === 0 ? '(max-width: 768px) 100vw, 55vw' : '(max-width: 768px) 50vw, 22vw'}
                    className="object-cover"
                    priority={i === 0}
                    loading={i === 0 ? undefined : 'lazy'}
                  />
                </div>
                <span className="flex flex-wrap justify-between gap-x-4 pt-3 text-[15px]">
                  <span className="font-medium transition-colors group-hover:text-aksen">{p.name}</span>
                  <span className="text-redup">
                    {[p.city?.name, p.isFeatured && 'Pilihan Editor'].filter(Boolean).join('. ')}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}
        <ul className="mt-12 flex flex-wrap justify-between gap-x-8 gap-y-2 border-y border-garis py-5 text-[15px]">
          <li>{angka(listingCount)} tempat makan</li>
          <li>{angka(cityCount)} kota dan kabupaten</li>
          <li>{angka(categoryCount)} kategori</li>
          <li>Gratis untuk pengunjung dan pemilik usaha</li>
        </ul>
      </section>

      {categories.length > 0 && (
        <section className="wadah pt-bagian">
          <JudulBagian label={label('Kategori')}>Mulai dari yang kamu pengin</JudulBagian>
          <div className="grid grid-cols-4 gap-x-3 gap-y-6 lg:grid-cols-8">
            {categories.slice(0, 8).map((c) => (
              <Link prefetch={false} key={c.slug} href={`/kategori/${c.slug}`} className="group min-w-0 leading-snug">
                <div className="relative aspect-square overflow-hidden bg-chip">
                  {c.image && (
                    <Image src={c.image} alt="" fill sizes="(max-width: 1024px) 25vw, 150px" className="object-cover" loading="lazy" />
                  )}
                </div>
                <span className="mt-3 block text-[15px] font-medium transition-colors group-hover:text-aksen sm:text-base">
                  {c.name}
                </span>
              </Link>
            ))}
          </div>
          <p className="mt-6">
            <Link prefetch={false} href="/kategori" className="tombol-tautan">
              Lihat semua kategori
            </Link>
          </p>
        </section>
      )}

      {utama?.featuredImageUrl && (
        <section className="wadah pt-bagian">
          <JudulBagian label={label('Pilihan editor')}>Kalau cuma sempat ke satu tempat</JudulBagian>
          <div className="grid gap-x-[clamp(32px,5vw,72px)] gap-y-8 lg:grid-cols-[1.5fr,1fr]">
            <FotoPeta nama={utama.name} foto={utama.featuredImageUrl} alamat={utama.address} coords={utama.coords ?? null} />
            <div className="flex min-w-0 flex-col justify-center gap-[22px]">
              <h3 className="judul-1 !text-[clamp(44px,4.6vw,68px)]">{utama.name}</h3>
              {featured[0].shortDescription && (
                <p className="line-clamp-4 text-[19px] leading-[1.55]">{featured[0].shortDescription}</p>
              )}
              <dl className="text-[15px]">
                {[
                  ['Kategori', utama.category?.name],
                  ['Kota', utama.city?.name],
                  ['Harga', utama.priceRange && (PRICE_RANGE_LABEL[utama.priceRange] ?? utama.priceRange)],
                  ['Rating', utama.rating > 0 && utama.rating.toFixed(1).replace('.', ',')],
                ].map(
                  ([nama, nilai]) =>
                    nilai && (
                      <div key={String(nama)} className="flex justify-between gap-4 border-t border-garis py-[11px]">
                        <dt className="text-redup">{nama}</dt>
                        <dd className="text-right font-medium">{nilai}</dd>
                      </div>
                    ),
                )}
              </dl>
              <Link prefetch={false} href={`/tempat-makan/${utama.slug}`} className="tombol-utama self-start">
                Lihat detail
              </Link>
            </div>
          </div>
          {lainnya.length > 0 && (
            <div className="mt-12 grid gap-x-[clamp(24px,5vw,72px)] gap-y-6 lg:grid-cols-2">
              {lainnya.map((l) => (
                <Link prefetch={false} key={l.id} href={`/tempat-makan/${l.slug}`} className="group flex items-center gap-5">
                  <div className="relative aspect-[4/3] w-[clamp(120px,14vw,200px)] flex-none overflow-hidden bg-chip">
                    {l.featuredImageUrl && (
                      <Image src={l.featuredImageUrl} alt="" fill sizes="200px" className="object-cover" loading="lazy" />
                    )}
                  </div>
                  <span className="min-w-0 leading-normal">
                    <span className="block font-judul text-[25px] font-semibold leading-tight transition-colors group-hover:text-aksen">
                      {l.name}
                    </span>
                    <span className="mt-1 line-clamp-2 text-[15px] text-redup">{l.shortDescription}</span>
                    <span className="text-[15px]">
                      {[l.city?.name, l.priceRange && (PRICE_RANGE_LABEL[l.priceRange] ?? l.priceRange)]
                        .filter(Boolean)
                        .join('. ')}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {tabs.length > 0 && (
        <section className="wadah pt-bagian">
          <KotaTabs label={label('Kota')} title="Lagi di kota mana?" cities={tabs} />
          {kotaLain.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-x-6 border-t border-garis pt-3 text-[15px]">
              <span className="text-redup">Kota lain</span>
              {kotaLain.map((c) => (
                <Link
                  prefetch={false}
                  key={c.slug}
                  href={`/kota/${c.slug}`}
                  className="py-2.5 font-medium transition-colors hover:text-aksen"
                >
                  {c.name}
                </Link>
              ))}
              <Link
                prefetch={false}
                href="/kota"
                className="py-2.5 font-medium underline underline-offset-4 transition-colors hover:text-aksen"
              >
                Semua kota
              </Link>
            </div>
          )}
        </section>
      )}

      <section className="wadah pt-bagian">
        <JudulBagian label={label('Sesuai kebutuhan')}>Makan sama siapa?</JudulBagian>
        <div className="grid gap-x-6 border-t border-garis sm:grid-cols-2 lg:grid-cols-4">
          {KEBUTUHAN.map((k) => (
            <Link
              prefetch={false}
              key={k.facility}
              href={kebutuhanHref(k.facility)}
              className="group flex gap-4 border-b border-garis pb-6 pt-[22px]"
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="mt-0.5 flex-none text-aksen"
              >
                <path d={k.ikon} />
              </svg>
              <span className="min-w-0">
              <span className="block font-judul text-[26px] font-semibold leading-tight transition-colors group-hover:text-aksen">
                {k.label}
              </span>
              <span className="mt-0.5 block text-[15px] text-redup">{k.teks}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {latestArticles.length > 0 && (
        <section className="wadah pt-bagian">
          <div className="flex flex-wrap items-end justify-between gap-x-10">
            <JudulBagian label={label('Blog')}>Bacaan sebelum makan</JudulBagian>
            <Link prefetch={false} href="/blog" className="tombol-tautan mb-8">
              Semua artikel
            </Link>
          </div>
          <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {latestArticles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}

      <section className="wadah pt-bagian">
        <JudulBagian label={label('Cara kerja')}>Dari lapar sampai duduk</JudulBagian>
        <ol className="grid gap-x-5 gap-y-8 lg:grid-cols-3">
          {LANGKAH.map((l, i) => (
            <li key={l.judul} className="border-t border-navy pt-[18px]">
              <p className="mb-7 text-[15px] font-medium text-aksen">Langkah {i + 1}</p>
              <h3 className="judul-3">{l.judul}</h3>
              <p className="mt-2 max-w-[360px] text-redup">{l.teks}</p>
            </li>
          ))}
        </ol>
      </section>

      <CTASection />
    </>
  );
}
