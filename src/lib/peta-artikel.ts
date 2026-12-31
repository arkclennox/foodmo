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
 * 31 December 2026.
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
};
