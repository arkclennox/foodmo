import Link from 'next/link';

/** Home page search. A plain GET form, so it also works before any script loads. */
export function SearchBar({ cities }: { cities: Array<{ slug: string; name: string }> }) {
  const label = 'min-w-0 py-2 text-[13px] leading-5 text-redup';
  const field = 'block h-11 w-full border-0 bg-transparent p-0 text-lg text-navy placeholder:text-redup';
  return (
    <form
      action="/tempat-makan"
      method="get"
      role="search"
      className="grid border-b-2 border-navy md:grid-cols-[3fr,minmax(180px,1fr),180px] md:gap-x-8"
    >
      <label className={label}>
        Lagi pengin apa?
        <input type="search" name="search" placeholder="Laksa, kopi, liwetan" className={field} />
      </label>
      <label className={`${label} border-t border-garis md:border-0`}>
        Kota
        <select name="city" defaultValue="" className={`${field} -ml-1`}>
          <option value="">Semua kota</option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="tombol-utama min-h-[60px] text-[17px]">
        Cari tempat
      </button>
    </form>
  );
}

const POPULER = [
  { href: '/kategori/nasi-goreng', label: 'Nasi goreng' },
  { href: '/kategori/restoran-padang', label: 'Masakan Padang' },
  { href: '/kategori/restoran-sunda', label: 'Masakan Sunda' },
  { href: '/kategori/restoran-jepang', label: 'Makanan Jepang' },
  { href: '/kategori/restoran-korea', label: 'Makanan Korea' },
];

export function CategoryQuickLinks() {
  return (
    <div className="mt-3.5 flex flex-wrap items-center gap-x-6 text-[15px]">
      <span className="text-redup">Populer</span>
      {POPULER.map((item) => (
        <Link
          prefetch={false}
          key={item.href}
          href={item.href}
          className="py-2.5 font-medium underline underline-offset-4 transition-colors hover:text-aksen"
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
