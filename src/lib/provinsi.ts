/**
 * Province and island group for the city index. The slugs below have no
 * province in the database, or still carry the one from before Papua was split.
 */
const PROVINSI_KOTA: Record<string, string> = {
  ambon: 'Maluku',
  badung: 'Bali',
  balikpapan: 'Kalimantan Timur',
  'banda-aceh': 'Aceh',
  'bandar-lampung': 'Lampung',
  banjarbaru: 'Kalimantan Selatan',
  batam: 'Kepulauan Riau',
  baubau: 'Sulawesi Tenggara',
  bengkulu: 'Bengkulu',
  binjai: 'Sumatera Utara',
  bitung: 'Sulawesi Utara',
  bogor: 'Jawa Barat',
  bontang: 'Kalimantan Timur',
  bukittinggi: 'Sumatera Barat',
  cimahi: 'Jawa Barat',
  cirebon: 'Jawa Barat',
  denpasar: 'Bali',
  dumai: 'Riau',
  gianyar: 'Bali',
  gorontalo: 'Gorontalo',
  jambi: 'Jambi',
  jayapura: 'Papua',
  'kabupaten-mimika': 'Papua Tengah',
  kendari: 'Sulawesi Tenggara',
  kupang: 'Nusa Tenggara Timur',
  lhokseumawe: 'Aceh',
  madiun: 'Jawa Timur',
  makassar: 'Sulawesi Selatan',
  mamuju: 'Sulawesi Barat',
  manado: 'Sulawesi Utara',
  manokwari: 'Papua Barat',
  mataram: 'Nusa Tenggara Barat',
  medan: 'Sumatera Utara',
  merauke: 'Papua Selatan',
  metro: 'Lampung',
  nabire: 'Papua Tengah',
  padang: 'Sumatera Barat',
  'palangka-raya': 'Kalimantan Tengah',
  palembang: 'Sumatera Selatan',
  palopo: 'Sulawesi Selatan',
  palu: 'Sulawesi Tengah',
  pangkalpinang: 'Kepulauan Bangka Belitung',
  parepare: 'Sulawesi Selatan',
  pekalongan: 'Jawa Tengah',
  pekanbaru: 'Riau',
  pematangsiantar: 'Sumatera Utara',
  pontianak: 'Kalimantan Barat',
  prabumulih: 'Sumatera Selatan',
  salatiga: 'Jawa Tengah',
  samarinda: 'Kalimantan Timur',
  serang: 'Banten',
  singkawang: 'Kalimantan Barat',
  sorong: 'Papua Barat Daya',
  'tangerang-selatan': 'Banten',
  tanjungpinang: 'Kepulauan Riau',
  tarakan: 'Kalimantan Utara',
  tasikmalaya: 'Jawa Barat',
  tegal: 'Jawa Tengah',
  ternate: 'Maluku Utara',
  timika: 'Papua Tengah',
  tomohon: 'Sulawesi Utara',
};

/** Island groups with their provinces, in the order the city index shows them. */
export const PULAU: Array<[pulau: string, provinsi: string[]]> = [
  ['Jawa', ['DKI Jakarta', 'Banten', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur']],
  ['Bali & Nusa Tenggara', ['Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur']],
  [
    'Sumatera',
    [
      'Aceh',
      'Sumatera Utara',
      'Sumatera Barat',
      'Riau',
      'Kepulauan Riau',
      'Jambi',
      'Sumatera Selatan',
      'Bengkulu',
      'Lampung',
      'Kepulauan Bangka Belitung',
    ],
  ],
  [
    'Kalimantan',
    ['Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara'],
  ],
  [
    'Sulawesi',
    [
      'Sulawesi Utara',
      'Gorontalo',
      'Sulawesi Tengah',
      'Sulawesi Barat',
      'Sulawesi Selatan',
      'Sulawesi Tenggara',
    ],
  ],
  [
    'Maluku & Papua',
    [
      'Maluku',
      'Maluku Utara',
      'Papua',
      'Papua Barat',
      'Papua Barat Daya',
      'Papua Tengah',
      'Papua Selatan',
    ],
  ],
];

export function provinsiKota(city: { slug: string; province: string | null }): string | null {
  const p = PROVINSI_KOTA[city.slug] ?? city.province?.trim();
  if (!p) return null;
  return p === 'Di Yogyakarta' ? 'DI Yogyakarta' : p;
}

/** Local specialities from the owner's design; only cities with a clear one. */
export const KHAS_KOTA: Record<string, string> = {
  jakarta: 'Warteg, warung legendaris',
  bogor: 'Asinan, soto kuning',
  bandung: 'Batagor, surabi',
  cirebon: 'Nasi jamblang, empal gentong',
  semarang: 'Lumpia, tahu gimbal, soto',
  solo: 'Tengkleng, nasi liwet, selat solo',
  surakarta: 'Tengkleng, nasi liwet, selat solo',
  tegal: 'Sate kambing muda, tahu aci',
  pekalongan: 'Soto tauto, sego megono',
  yogyakarta: 'Gudeg, angkringan',
  surabaya: 'Rawon, rujak cingur, lontong balap',
  malang: 'Bakso, cwie mie',
  madiun: 'Pecel',
  banyuwangi: 'Sego tempong, nasi cawuk',
  gresik: 'Nasi krawu, pudak',
  denpasar: 'Babi guling, nasi campur',
  mataram: 'Ayam taliwang, sate bulayak',
  kupang: 'Sei sapi, ikan bakar',
  medan: 'Bihun bebek, soto medan, kopi tiam',
  padang: 'Rendang, sate padang, nasi kapau',
  palembang: 'Pempek, tekwan',
  pontianak: 'Pisang goreng srikaya, choi pan',
  banjarmasin: 'Soto banjar',
  balikpapan: 'Kepiting, seafood',
  samarinda: 'Nasi kuning, amplang',
  tarakan: 'Kepiting soka',
  manado: 'Tinutuan, seafood',
  gorontalo: 'Binte biluhuta',
  palu: 'Kaledo',
  makassar: 'Coto, konro, pallubasa',
  palopo: 'Kapurung, ikan bakar',
  kendari: 'Sinonggi, seafood',
  ambon: 'Papeda, ikan kuah kuning',
  jayapura: 'Papeda, ikan bakar colo-colo',
  merauke: 'Sate rusa',
};

const DEKAT_JAKARTA = ['bogor', 'depok', 'tangerang', 'bekasi', 'tangerang-selatan'];

/** Neighbours for the block under a city page; `cities` must be sorted by size. */
export function kotaSekitar<T extends { slug: string; province: string | null }>(
  city: { slug: string; name: string; province: string | null },
  cities: T[],
): { judul: string; kota: T[] } | null {
  const lain = cities.filter((c) => c.slug !== city.slug);
  if (city.slug === 'jakarta') {
    return { judul: 'Masih dekat Jakarta', kota: lain.filter((c) => DEKAT_JAKARTA.includes(c.slug)).slice(0, 4) };
  }
  const provinsi = provinsiKota(city);
  const kota = provinsi ? lain.filter((c) => provinsiKota(c) === provinsi).slice(0, 8) : [];
  return kota.length > 0 ? { judul: `Masih di ${provinsi}`, kota } : null;
}
