import { prisma } from '@/lib/db';

/**
 * Maps administrative BPS city slugs (e.g. `kota-surakarta`, `kabupaten-sleman`)
 * to FoodMo's canonical active city slugs so listings never fragment into thin pages.
 */
export const CANONICAL_CITY_SLUG_ALIASES: Record<string, string> = {
  'kota-jakarta-selatan': 'jakarta-selatan',
  'kota-jakarta-utara': 'jakarta-utara',
  'kota-jakarta-barat': 'jakarta',
  'kota-jakarta-pusat': 'jakarta',
  'kota-jakarta-timur': 'jakarta',
  'kota-surakarta': 'solo',
  surakarta: 'solo',
  'kabupaten-sukoharjo': 'solo',
  'kabupaten-sleman': 'yogyakarta',
  'kota-yogyakarta': 'yogyakarta',
  'kabupaten-bantul': 'yogyakarta',
  'kabupaten-badung': 'bali',
  'kota-denpasar': 'bali',
  'kabupaten-gianyar': 'bali',
  'kota-bandung': 'bandung',
  'kota-surabaya': 'surabaya',
  'kota-semarang': 'semarang',
  'kota-malang': 'malang',
  'kota-medan': 'medan',
  'kota-bekasi': 'bekasi',
  'kota-depok': 'depok',
  'kota-tangerang': 'tangerang',
  'kota-batu': 'batu',
  'kota-blitar': 'blitar',
  'kota-kediri': 'kediri',
  'kota-magelang': 'magelang',
  'kota-pasuruan': 'pasuruan',
  'kota-probolinggo': 'probolinggo',
  'kota-banjarmasin': 'banjarmasin',
  'kota-sukabumi': 'sukabumi',
  'kabupaten-sidoarjo': 'sidoarjo',
  'kabupaten-gresik': 'gresik',
  'kabupaten-jember': 'jember',
  'kabupaten-banyuwangi': 'banyuwangi',
  'kabupaten-lamongan': 'lamongan',
  'kabupaten-lumajang': 'lumajang',
  'kabupaten-situbondo': 'situbondo',
  'kabupaten-bondowoso': 'bondowoso',
  'kabupaten-kulon-progo': 'kulon-progo',
};

export async function normalizeCityId(cityId: string | null | undefined): Promise<string | null> {
  if (!cityId) return null;
  const city = await prisma.city.findUnique({
    where: { id: cityId },
    select: { id: true, slug: true },
  });
  if (!city) return cityId;

  const targetSlug =
    CANONICAL_CITY_SLUG_ALIASES[city.slug] ??
    (/^(kota|kabupaten)-/.test(city.slug) ? city.slug.replace(/^(kota|kabupaten)-/, '') : null);

  if (!targetSlug || targetSlug === city.slug) return city.id;

  const canonical = await prisma.city.findUnique({
    where: { slug: targetSlug },
    select: { id: true },
  });
  return canonical ? canonical.id : city.id;
}
