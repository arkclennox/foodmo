import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { FormulirRestoran } from '@/components/FormulirRestoran';
import { parseJsonArray } from '@/lib/json-fields';
import { jamPerHari } from '@/lib/opening-hours';
import { getHomepageFeaturedListings, listCities } from '@/lib/queries';
import { breadcrumbSchema, jsonLdScript } from '@/lib/schema';
import { buildMetadata } from '@/lib/seo';

export const revalidate = 86400; // 1 hari

export const metadata: Metadata = buildMetadata({
  title: 'Daftarkan Restoran, Kafe, atau Warung Gratis',
  description:
    'Pasang profil restoran, kafe, atau warungmu di Foodmo: foto, menu, peta, dan kontak WhatsApp. Gratis, tanpa biaya bulanan atau komisi.',
  path: '/untuk-restoran',
});

const ALASAN = [
  [
    'Aplikasi pesan antar memotong komisi dari tiap pesanan.',
    'Gratis, tanpa komisi',
    'Tamu datang dan bayar langsung ke kamu. Foodmo tidak mengambil bagian.',
  ],
  [
    'Reservasi tercampur dengan chat keluarga dan supplier.',
    'Pesan reservasi yang rapi',
    'Tiap pesan WhatsApp datang dengan format sama: jumlah orang, tanggal, dan jam.',
  ],
  [
    'Calon tamu hanya menemukan nama dan titik di peta.',
    'Profil lengkap dengan peta',
    'Cerita tempatmu, menu andalan, fasilitas, kontak, dan rute Google Maps.',
  ],
];

const LANGKAH = [
  ['Isi formulir', 'Tulis nama tempat, alamat, dan kontakmu. Foto dan menu boleh menyusul.'],
  ['Kami verifikasi', 'Tim Foodmo mencocokkan data dan membalas dalam 1–3 hari kerja.'],
  ['Profilmu tayang', 'Tamu bisa menemukan, menghubungi, dan memesan meja langsung ke WhatsApp-mu.'],
];

const FITUR = [
  ['Profil dengan foto dan cerita', 'Termasuk menu andalan, fasilitas, dan jam buka.'],
  ['Peta dan rute Google Maps', 'Titiknya kami pasang dari alamatmu.'],
  ['Tautan kontak', 'WhatsApp, telepon, Instagram, TikTok, dan ShopeeFood.'],
  ['Reservasi lewat WhatsApp', 'Pesannya langsung masuk ke nomormu.'],
  ['Peluang jadi Pilihan Editor', 'Dipilih tim editor, tidak bisa dibeli.'],
  ['Perbarui data kapan saja', 'Kirim perubahan lewat formulir yang sama.'],
];

const TANYA = [
  ['Benar-benar gratis?', 'Ya. Tidak ada biaya pendaftaran, biaya bulanan, atau komisi dari tamu yang datang.'],
  [
    'Lalu Foodmo dapat uang dari mana?',
    'Dari iklan, kalau sedang dipasang di situs. Pemilik tempat makan tidak ditagih apa pun.',
  ],
  [
    'Apa yang diperiksa sebelum tayang?',
    'Nama resmi, alamat, kategori, dan jejak digital seperti Google Maps, media sosial, atau situs resmi.',
  ],
  ['Berapa lama prosesnya?', 'Kami membalas dalam 1–3 hari kerja setelah datamu masuk.'],
  [
    'Tempat saya sudah ada di Foodmo, tapi datanya salah.',
    'Pilih “Perbarui data” di formulir, lalu tulis bagian yang perlu diubah. Itu juga gratis.',
  ],
];

const jamTeks = (m: number) =>
  `${String(Math.floor(m / 60) % 24).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;

export default async function UntukRestoranPage() {
  const [pilihan, cities] = await Promise.all([getHomepageFeaturedListings(), listCities()]);
  // A real place serves as the example, so nothing on the card is made up.
  const [contoh, latar] = pilihan;
  const jam = contoh ? jamPerHari(contoh.openingHours) : [];
  const samaTiapHari = Boolean(jam[0]?.length) && jam.every((h) => JSON.stringify(h) === JSON.stringify(jam[0]));
  const rincian = contoh
    ? [
        ['Jam buka', samaTiapHari ? jam[0]!.map(([a, b]) => `${jamTeks(a)}–${jamTeks(b)}`).join(', ') : ''],
        ['Menu andalan', parseJsonArray<string>(contoh.menuHighlights)[0] ?? ''],
        ['Biaya tampil', 'Gratis'],
      ].filter(([, nilai]) => nilai)
    : [];

  return (
    <>
      <section className="wadah grid items-center gap-x-[clamp(40px,6vw,88px)] gap-y-12 pt-[clamp(40px,5vw,72px)] lg:grid-cols-[1.2fr,1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          <p className="label-kecil">Untuk pemilik restoran &amp; kafe</p>
          <h1 className="judul-1">Meja kosongmu layak diisi tamu yang datang.</h1>
          <p className="max-w-[520px] text-lg text-redup">
            Pasang profil tempat makanmu di Foodmo supaya mudah ditemukan orang yang mau makan di tempat.
            Semuanya gratis.
          </p>
          <div className="flex flex-wrap items-center gap-x-[26px] gap-y-2">
            <a href="#daftar" className="tombol-utama">
              Daftarkan gratis
            </a>
            <a href="#fitur" className="tombol-tautan">
              Lihat yang kamu dapat
            </a>
          </div>
          <p className="text-[15px]">Tanpa biaya pendaftaran, biaya bulanan, atau komisi.</p>
        </div>
        {contoh && (
          <div className="relative min-w-0 overflow-hidden bg-chip px-[clamp(16px,3vw,44px)] py-[clamp(20px,4vw,56px)]">
            {latar?.featuredImageUrl && (
              <Image src={latar.featuredImageUrl} alt="" fill sizes="(max-width: 1024px) 100vw, 560px" className="object-cover" />
            )}
            <div className="relative bg-white p-3.5 pb-6">
              <div className="relative h-[200px] overflow-hidden bg-chip">
                {contoh.featuredImageUrl && (
                  <Image
                    src={contoh.featuredImageUrl}
                    alt={contoh.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 480px"
                    className="object-cover"
                  />
                )}
              </div>
              <div className="px-2 pt-[18px]">
                <h2 className="judul-3">{contoh.name}</h2>
                <p className="mt-0.5 text-[15px] text-redup">
                  {[contoh.category?.name, contoh.city?.name].filter(Boolean).join(' di ')}
                </p>
                <dl className="mt-4 text-[15px]">
                  {rincian.map(([nama, nilai]) => (
                    <div key={nama} className="flex justify-between gap-4 border-t border-garis py-2.5">
                      <dt className="text-redup">{nama}</dt>
                      <dd className="text-right font-medium">{nilai}</dd>
                    </div>
                  ))}
                </dl>
                <Link
                  prefetch={false}
                  href={`/tempat-makan/${contoh.slug}`}
                  className="tombol-gelap mt-3 w-full !min-h-[44px] !text-[15px]"
                >
                  Lihat profilnya
                </Link>
                <p className="mt-3.5 text-sm text-redup">Contoh profil di Foodmo.</p>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="wadah pt-bagian">
        <h2 className="judul-2 mb-8">Kenapa Foodmo</h2>
        <div className="border-b border-garis">
          {ALASAN.map(([masalah, judul, teks]) => (
            <div key={judul} className="grid gap-x-12 gap-y-1.5 border-t border-garis py-[26px] md:grid-cols-[1fr,1.4fr]">
              <p className="text-[17px] text-redup">{masalah}</p>
              <div>
                <h3 className="judul-3 !text-[30px]">{judul}</h3>
                <p className="mt-1.5">{teks}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="wadah pt-bagian">
        <h2 className="judul-2 mb-8">Cara bergabung</h2>
        <ol className="grid gap-x-5 gap-y-8 md:grid-cols-3">
          {LANGKAH.map(([judul, teks], i) => (
            <li key={judul} className="border-t border-navy pt-[18px]">
              <p className="mb-3 text-[15px] font-medium text-aksen md:mb-7">Langkah {i + 1}</p>
              <h3 className="judul-3">{judul}</h3>
              <p className="mt-2 max-w-[360px] text-redup">{teks}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="fitur" className="wadah pt-bagian">
        <div className="grid gap-x-[72px] gap-y-10 bg-navy p-[clamp(28px,5vw,72px)] text-white lg:grid-cols-[1fr,1.4fr]">
          <div className="min-w-0">
            <h2 className="judul-2">Semua fitur, satu harga</h2>
            <p className="mt-5 font-judul text-[clamp(123px,15.4vw,224px)] font-semibold leading-[0.9] tracking-[-0.015em]">
              Rp0
            </p>
            <p className="mb-7 mt-14 max-w-[360px] text-[17px] text-[#C9CDE2]">
              Tidak ada paket berbayar. Warung kecil dan restoran besar mendapat hal yang sama.
            </p>
            <a href="#daftar" className="tombol-utama">
              Daftarkan gratis
            </a>
          </div>
          <ul className="min-w-0">
            {FITUR.map(([judul, teks]) => (
              <li key={judul} className="border-t border-[#3A4070] py-4">
                <p className="text-lg font-medium">{judul}</p>
                <p className="text-[#C9CDE2]">{teks}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="wadah grid items-start gap-x-[clamp(40px,7vw,104px)] gap-y-16 pt-bagian lg:grid-cols-[1fr,1.15fr]">
        <div className="min-w-0">
          <h2 className="judul-2 mb-6">Yang sering ditanya</h2>
          <div className="border-b border-garis">
            {TANYA.map(([tanya, jawab], i) => (
              <details key={tanya} open={i === 0} className="border-t border-garis">
                <summary className="cursor-pointer py-[18px] text-[17px] font-medium leading-[1.4] transition-colors hover:text-aksen">
                  {tanya}
                </summary>
                <p className="mb-5 text-redup">{jawab}</p>
              </details>
            ))}
          </div>
        </div>
        <div id="daftar" className="min-w-0 scroll-mt-5 bg-lembut p-[clamp(22px,3.2vw,44px)]">
          <FormulirRestoran kota={cities.map((c) => c.name)} />
        </div>
      </section>

      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbSchema([
              { name: 'Beranda', url: '/' },
              { name: 'Untuk Restoran', url: '/untuk-restoran' },
            ]),
          ),
        }}
      />
    </>
  );
}
