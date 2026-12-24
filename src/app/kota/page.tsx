import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb';
import { CariKota, type Wilayah } from '@/components/CariKota';
import { KepalaHalaman } from '@/components/KepalaHalaman';
import { prisma } from '@/lib/db';
import { KHAS_KOTA, PULAU, provinsiKota } from '@/lib/provinsi';
import { getCityTiles } from '@/lib/queries';
import { buildMetadata } from '@/lib/seo';
import { unstable_cache } from 'next/cache';

export const revalidate = 86400; // 1 hari

export const metadata: Metadata = buildMetadata({
  title: 'Jelajahi Berdasarkan Kota',
  description:
    'Daftar lengkap kota tempat FoodMo mengkurasi rekomendasi tempat makan — Jakarta, Bandung, Surabaya, Yogyakarta, Bali, dan lainnya.',
  path: '/kota',
});

const getCitiesWithCount = unstable_cache(
  async () => {
    return prisma.city.findMany({
      where: { listings: { some: { status: 'published' } } },
      include: {
        _count: { select: { listings: { where: { status: 'published' } } } },
      },
      orderBy: { name: 'asc' },
    });
  },
  ['kota-index'],
  { revalidate: 86400, tags: ['cities', 'listings', 'listings-list'] },
);

type Kota = Awaited<ReturnType<typeof getCitiesWithCount>>[number];

function kelompokkan(cities: Kota[]): Wilayah[] {
  const perProvinsi = new Map<string, Kota[]>();
  for (const c of cities) {
    const p = provinsiKota(c) ?? 'Lainnya';
    perProvinsi.set(p, [...(perProvinsi.get(p) ?? []), c]);
  }
  const dikenal = new Set(PULAU.flatMap(([, provinsi]) => provinsi));
  const sisa = [...perProvinsi.keys()].filter((p) => !dikenal.has(p)).sort();
  return [...PULAU, ['Lainnya', sisa] as [string, string[]]].flatMap(([pulau, provinsi]) =>
    provinsi.flatMap((p) => {
      const kota = perProvinsi.get(p);
      if (!kota) return [];
      return [
        {
          pulau,
          provinsi: p,
          kota: kota.map((c) => ({
            name: c.name,
            slug: c.slug,
            khas: KHAS_KOTA[c.slug] ?? '',
            count: c._count.listings,
          })),
        },
      ];
    }),
  );
}

export default async function KotaIndexPage() {
  const [cities, tiles] = await Promise.all([getCitiesWithCount(), getCityTiles()]);

  return (
    <div className="wadah pt-5">
      <Breadcrumb items={[{ label: 'Beranda', href: '/' }, { label: 'Kota' }]} />
      <KepalaHalaman
        label={`Kota · ${cities.length.toLocaleString('id-ID')} kota dan kabupaten`}
        title="Makan enak ada di tiap kota"
      >
        <p>Pilih kotamu, lalu lihat tempat makan lengkap dengan alamat, kontak, dan petanya.</p>
      </KepalaHalaman>
      <div className="grid grid-cols-2 gap-x-4 gap-y-7 lg:grid-cols-4">
        {tiles.map((c, i) => (
          <Link prefetch={false} key={c.slug} href={`/kota/${c.slug}`} className="group min-w-0">
            <div className="relative aspect-[4/5] overflow-hidden bg-chip">
              {c.image && (
                <Image
                  src={c.image}
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 50vw, 320px"
                  className="object-cover"
                  priority={i === 0}
                />
              )}
            </div>
            <span className="mt-3 block font-judul text-[25px] font-semibold leading-tight transition-colors group-hover:text-aksen">
              {c.name}
            </span>
            {KHAS_KOTA[c.slug] && <span className="mt-0.5 block text-[15px] text-redup">{KHAS_KOTA[c.slug]}</span>}
          </Link>
        ))}
      </div>
      <section className="pt-bagian">
        <CariKota wilayah={kelompokkan(cities)} />
      </section>
    </div>
  );
}
