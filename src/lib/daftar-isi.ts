export type ButirIsi = { id: string; teks: string };

const ENTITAS: Record<string, string> = { amp: '&', quot: '"', '#39': "'", apos: "'", nbsp: ' ', lt: '<', gt: '>' };

/** Gives every <h2> an id and returns the list of headings for the contents menu. */
export function daftarIsi(html: string): { html: string; isi: ButirIsi[] } {
  const isi: ButirIsi[] = [];
  const hasil = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (utuh, atribut: string, dalam: string) => {
    const teks = dalam
      .replace(/<[^>]+>/g, '')
      .replace(/&(#?\w+);/g, (m, e: string) => ENTITAS[e] ?? m)
      .trim();
    if (!teks) return utuh;
    const adaId = atribut.match(/\bid="([^"]+)"/)?.[1];
    const dasar =
      teks
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'bagian';
    let id = adaId ?? dasar;
    for (let n = 2; !adaId && isi.some((b) => b.id === id); n += 1) id = `${dasar}-${n}`;
    isi.push({ id, teks });
    return adaId ? utuh : `<h2 id="${id}"${atribut}>${dalam}</h2>`;
  });
  return { html: hasil, isi };
}
