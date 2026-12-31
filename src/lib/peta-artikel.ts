import { googleMapsHref, petaSrc, type Tempat } from '@/components/PetaTempat';

export type TempatArtikel = Tempat & { slug: string; mapsUrl?: string | null };

const TAUTAN = /href="(?:https?:\/\/(?:www\.)?foodmo\.id)?\/tempat-makan\/([a-z0-9-]+)/g;

/** Slugs of every place page the article links to, in order, without repeats. */
export const slugTempat = (html: string) => [...new Set([...html.matchAll(TAUTAN)].map((m) => m[1]))];

const aman = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function gambarPeta(t: TempatArtikel, tinggi: string) {
  return (
    `<figure class="!m-0 min-w-0"><iframe loading="lazy" title="${aman(`Peta lokasi ${t.nama}`)}" src="${aman(petaSrc(t))}"` +
    ` class="block w-full border-0 bg-chip ${tinggi}" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>` +
    `<figcaption class="mt-2 text-[15px] leading-normal text-redup"><span class="font-medium text-navy">${aman(t.nama)}</span><br>` +
    `<a href="${aman(t.mapsUrl || googleMapsHref(t))}" target="_blank" rel="noopener noreferrer"` +
    ` aria-label="${aman(`Buka ${t.nama} di Google Maps`)}">Buka di Google Maps</a></figcaption></figure>`
  );
}

const blokPeta = (tempat: TempatArtikel[]) =>
  tempat.length === 1
    ? `<div class="not-prose my-6">${gambarPeta(tempat[0], 'h-[300px]')}</div>`
    : `<div class="not-prose my-6 grid gap-x-5 gap-y-7 sm:grid-cols-2">${tempat.map((t) => gambarPeta(t, 'h-[240px]')).join('')}</div>`;

/**
 * Adds a Google map for every place in the article, once each, at the end of
 * the section about it: the one with the place in its heading, else the first
 * section that links to it. Places only linked in the opening get their map there.
 */
export function sisipkanPeta(slugArtikel: string, html: string, tempat: TempatArtikel[]): string {
  const bagian = html.split(/(?=<h[23][\s>])/i);
  const kepala = bagian.map((b) => b.match(/^<h[23][^>]*>[\s\S]*?<\/h[23]>/i)?.[0] ?? '');
  const isi: TempatArtikel[][] = bagian.map(() => []);

  const urut = slugTempat(html);
  const bySlug = new Map(tempat.map((t) => [t.slug, t]));
  for (const slug of urut) {
    const t = bySlug.get(slug);
    if (!t) continue;
    const ada = (s: string) => slugTempat(s).includes(slug);
    let i = kepala.findIndex(ada);
    if (i < 0) i = bagian.findIndex((b, n) => kepala[n] !== '' && ada(b));
    isi[i < 0 ? 0 : i].push(t);
  }
  for (const { judul, ...t } of LOKASI_LUAR[slugArtikel] ?? []) {
    const i = kepala.findIndex((k) => k.includes(judul));
    if (i >= 0) isi[i].push({ ...t, slug: '', mapsUrl: googleMapsHref({ ...t, coords: null }) });
  }
  return bagian.map((b, i) => (isi[i].length ? b + blokPeta(isi[i]) : b)).join('');
}

/**
 * Places that articles discuss but the directory does not list. `judul` is part
 * of the heading of the section that gets the map. Checked on Google Maps on
 * 31 December 2026, the "cafe-24-jam" ones on 1 January 2027.
 */
const LOKASI_LUAR: Record<string, (Tempat & { judul: string })[]> = {
  'festival-kuliner-nataru-2026-2027-ancol-senen-jaya-karawang': [
    { judul: 'Pasar Seni Ancol', nama: 'Pasar Seni Ancol', alamat: 'Ancol, Jakarta Utara', coords: [-6.1264924, 106.8389517] },
    { judul: 'Senen Jaya', nama: 'Senen Jaya 1&2', alamat: 'Jl. Pasar Senen, Jakarta Pusat', coords: [-6.1770161, 106.8427412] },
    { judul: 'Karawang Central Plaza', nama: 'Karawang Central Plaza', alamat: 'Jl. Galuh Mas Raya, Karawang', coords: [-6.327543, 107.292662] },
  ],
  'kafe-jalan-tunjungan-alltime-buns-ludic-tutup-akhir-2026': [
    { judul: 'Alltime Buns tutup', nama: 'Alltime Buns', alamat: 'Jl. Tunjungan No. 30, Surabaya', coords: [-7.2576854, 112.7377899] },
    { judul: 'Ludic dan pola', nama: 'Ludic Cafe Tunjungan', alamat: 'Jl. Tunjungan, Surabaya', coords: [-7.2577416, 112.7378144] },
  ],
  'fountain-palang-merah-medan-tutup-ikon-es-krim-sejak-1988': [
    { judul: 'Masih bisa ke mana', nama: 'Fountain Ice Cream Cemara Asri', alamat: 'Cemara Asri, Medan', coords: [3.6346791, 98.7000571] },
  ],
  'cafe-24-jam-tebet': [
    { judul: 'ARAH Coffee Tebet', nama: 'ARAH Coffee Tebet', alamat: 'Jl. Tebet Timur Dalam Raya No.39, Jakarta', coords: [-6.2395786, 106.8561285] },
    { judul: 'Kopi Domu', nama: 'Kopi Domu', alamat: 'Jl. Tebet Barat IX No.58, Jakarta', coords: [-6.2389374, 106.8481586] },
    { judul: 'Warkop AA 24 Jam', nama: 'Warkop AA 24 Jam', alamat: 'Jl. Lapangan Ros Utara No.32, Jakarta', coords: [-6.2250889, 106.857328] },
    { judul: 'Three O\'Clock Tebet Raya', nama: 'Three O\'Clock Tebet Raya', alamat: 'Jl. Tebet Raya, Jakarta', coords: [-6.2295945, 106.8533355] },
    { judul: 'Cafe mana yang hanya 24 jam di akhir pekan?', nama: 'Kopi Kenangan Ruko Tebet', alamat: 'Jl. Tebet Raya, Jakarta', coords: [-6.2286025, 106.8545803] },
    { judul: 'Kalau tempat di Tebet penuh, ke mana?', nama: 'Lucky Cat Coffee & Kitchen', alamat: 'Plaza Festival, Jl. H.R. Rasuna Said, Jakarta', coords: [-6.2215466, 106.8334701] },
  ],
  'cafe-24-jam-pekanbaru': [
    { judul: 'Cafe 24 jam mana yang dekat Unri Panam?', nama: 'Samara Coffee & Space', alamat: 'Jl. Merpati Sakti No.22, Simpang Baru, Pekanbaru', coords: [0.4745313, 101.3720175] },
    { judul: 'Cafe 24 jam mana yang dekat Unri Panam?', nama: 'Barak Kopi', alamat: 'Jl. Merpati Sakti No.15, Simpang Baru, Pekanbaru', coords: [0.4656112, 101.3720242] },
    { judul: 'Mana yang ada di sekitar Sudirman dan Wonorejo?', nama: 'SANAMA+ Sudirman', alamat: 'Jl. Jend. Sudirman No.498, Wonorejo, Pekanbaru', coords: [0.5032778, 101.4537655] },
    { judul: 'Mana yang ada di sekitar Sudirman dan Wonorejo?', nama: 'Tanakala Coffee', alamat: 'Jl. Cempedak No.16, Wonorejo, Pekanbaru', coords: [0.5051889, 101.4476054] },
    { judul: 'Mana yang ada di Sukajadi dan Payung Sekaki?', nama: 'Pillar Coffee Durian', alamat: 'Jl. Durian No.39, Jadirejo, Pekanbaru', coords: [0.5163727, 101.4410936] },
    { judul: 'Mana yang ada di Sukajadi dan Payung Sekaki?', nama: 'Bhadrika Coffeespace', alamat: 'Jl. Rajawali No.55, Sukajadi, Pekanbaru', coords: [0.513209, 101.4334532] },
    { judul: 'Mana yang ada di Sukajadi dan Payung Sekaki?', nama: 'TETRA Coffee & Eatery', alamat: 'Jl. Serayu No.1G, Labuh Baru Timur, Pekanbaru', coords: [0.5182022, 101.4258459] },
    { judul: 'Mana yang ada di Simpang Tiga?', nama: 'Dhapu Coffee & Space', alamat: 'Jl. Jend. Sudirman, Simpang Tiga, Pekanbaru', coords: [0.4739816, 101.4545956] },
    { judul: 'Mana yang ada di Simpang Tiga?', nama: 'SANAMA+ Marpoyan', alamat: 'Jl. Kaharuddin Nasution, Simpang Tiga, Pekanbaru', coords: [0.4491419, 101.4513335] },
  ],
  'cafe-24-jam-solo': [
    { judul: 'Cafe 24 jam mana yang ada di Jalan Slamet Riyadi?', nama: 'La Luna Coffee & Eatery', alamat: 'Jl. Slamet Riyadi No.102, Solo', coords: [-7.5705254, 110.823517] },
    { judul: 'Cafe 24 jam mana yang ada di Jalan Slamet Riyadi?', nama: 'Kavelokka', alamat: 'Jl. Slamet Riyadi No.151, Solo', coords: [-7.5706465, 110.822684] },
    { judul: 'Cafe 24 jam mana yang ada di Jalan Slamet Riyadi?', nama: 'Satuperlima Coffee & Co', alamat: 'Jl. Slamet Riyadi No.418, Solo', coords: [-7.5634582, 110.8002845] },
    { judul: 'Cafe 24 jam mana yang dekat pusat kota dan stasiun?', nama: 'KOV Koffie Yard', alamat: 'Jl. Dr. Rajiman No.301, Solo', coords: [-7.5726997, 110.8173344] },
    { judul: 'Bagaimana dengan Jebres, Manahan, dan Kerten?', nama: '28 Coffee Jebres', alamat: 'Jl. Sutan Syahrir No.42c, Solo', coords: [-7.5654737, 110.8309016] },
    { judul: 'Bagaimana dengan Jebres, Manahan, dan Kerten?', nama: 'FORK Solo', alamat: 'Jl. Menteri Supeno No.19, Manahan, Solo', coords: [-7.5530278, 110.8046981] },
    { judul: 'Bagaimana dengan Jebres, Manahan, dan Kerten?', nama: 'Little Tiam', alamat: 'Jl. Dr. Wahidin No.39, Penumping, Solo', coords: [-7.5691977, 110.8053515] },
  ],
  'cafe-24-jam-semarang': [
    { judul: 'Cafe 24 jam mana yang ada di Tembalang?', nama: 'Ejaankoffie', alamat: 'Jl. Banjarsari Selatan No.48B, Semarang', coords: [-7.0616974, 110.4358844] },
    { judul: 'Cafe 24 jam mana yang ada di Tembalang?', nama: 'Disapa Kopi Kedungmundu', alamat: 'Jl. Kedungmundu, Sambiroto, Semarang', coords: [-7.0251203, 110.4603423] },
    { judul: 'Mana yang ada di Gombel, Banyumanik, dan Candisari?', nama: 'Anak Panah Kopi Pawiyatan', alamat: 'Jl. Pawiyatan Luhur II No.1, Semarang', coords: [-7.0288547, 110.4074633] },
    { judul: 'Mana yang ada di Gombel, Banyumanik, dan Candisari?', nama: 'November Coffee', alamat: 'Jl. Teuku Umar No.18, Semarang', coords: [-7.0266688, 110.4190219] },
    { judul: 'Mana yang ada di pusat kota dan Kota Lama?', nama: 'Dirasa Kopi', alamat: 'Jl. Veteran No.60, Semarang', coords: [-6.9968455, 110.4169719] },
    { judul: 'Mana yang ada di pusat kota dan Kota Lama?', nama: 'Anak Panah Kopi Gajah Mada Plus', alamat: 'Jl. Gajahmada No.91, Semarang', coords: [-6.9814446, 110.4213255] },
    { judul: 'Mana yang ada di pusat kota dan Kota Lama?', nama: 'Hero Coffee Lights 24 Jam', alamat: 'Jl. Pemuda No.88, Semarang', coords: [-6.9787891, 110.4149188] },
    { judul: 'Mana yang ada di pusat kota dan Kota Lama?', nama: 'Redsoul', alamat: 'Jl. Cendrawasih No.46, Semarang', coords: [-6.966462, 110.4295953] },
    { judul: 'Cafe 24 jam mana yang ada di Ngaliyan?', nama: 'Kopi Kenangan Ruko Ngaliyan', alamat: 'Ruko Ngaliyan, Purwoyoso, Semarang', coords: [-7.0011013, 110.3410675] },
    { judul: 'Cafe mana yang hanya 24 jam di akhir pekan?', nama: 'Ideologist Coffee', alamat: 'Jl. Setia Budi No.28, Ngesrep, Semarang', coords: [-7.0384252, 110.4211571] },
  ],
  'cafe-24-jam-bandung': [
    { judul: 'Cafe 24 jam mana yang ada di Dago?', nama: 'SUGU Cafe', alamat: 'Jl. Ir. H. Juanda No.32, Bandung', coords: [-6.9029187, 107.6116616] },
    { judul: 'Cafe 24 jam mana yang ada di Dago?', nama: 'Dreams Social Life', alamat: 'Jl. Ir. H. Juanda No.286-288, Bandung', coords: [-6.8803035, 107.6164488] },
    { judul: 'Mana yang ada di Braga dan Jalan Riau?', nama: 'FORK', alamat: 'Jl. Lembong No.8, Braga, Bandung', coords: [-6.9164042, 107.6094078] },
    { judul: 'Mana yang ada di Braga dan Jalan Riau?', nama: 'Kalaras Urban Town', alamat: 'Jl. L.L.R.E. Martadinata No.47a, Bandung', coords: [-6.9062377, 107.6145048] },
    { judul: 'Mana yang ada di Bandung utara?', nama: 'Cloudpath Coffee and Space', alamat: 'Jl. Siliwangi No.14, Bandung', coords: [-6.8840381, 107.6060927] },
    { judul: 'Mana yang ada di Bandung utara?', nama: 'CW Coffee & Eatery', alamat: 'Jl. Gegerkalong Girang No.27, Bandung', coords: [-6.8646503, 107.592366] },
  ],
  'cafe-24-jam': [
    { judul: 'Apakah label "Buka 24 jam" berlaku setiap hari?', nama: 'Kopi Kenangan Ruko Tebet', alamat: 'Jl. Tebet Raya, Jakarta', coords: [-6.2286025, 106.8545803] },
    { judul: 'Apakah label "Buka 24 jam" berlaku setiap hari?', nama: 'Ideologist Coffee', alamat: 'Jl. Setia Budi No.28, Ngesrep, Semarang', coords: [-7.0384252, 110.4211571] },
  ],
};
