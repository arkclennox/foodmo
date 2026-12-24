'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ListingCard, type ListingCardData } from './ListingCard';
import { FilterDialog } from './FilterDialog';
import { Pagination } from './Pagination';
import { AdsterraBanner } from './AdsterraBanner';
import { PetaTempat, googleMapsHref } from './PetaTempat';
import { DEFAULT_PAGE_SIZE, PRICE_RANGE_LABEL } from '@/lib/constants';
import { KEBUTUHAN } from '@/lib/kebutuhan';
import { DEFAULT_SORT, type DirectoryState } from '@/lib/listing-index';

type Option = { slug: string; name: string };

export type DirectoryOptions = {
  basePath: string;
  /** Filters baked into the page (e.g. the city on /kota/[slug]); never put in the URL. */
  fixed?: Partial<Pick<DirectoryState, 'city' | 'category'>>;
  categories: Option[];
  cities: Option[];
  facilities: string[];
  hideCity?: boolean;
  hideCategory?: boolean;
  /** Page heading, shown beside the search field. */
  heading?: { label: string; title: string };
  /** Show the row of shortcuts from lib/kebutuhan. */
  kebutuhan?: boolean;
  /** Cities offered as tabs in the toolbar. */
  tabKota?: Option[];
};

const URUTAN: Array<[value: string, label: string]> = [
  [DEFAULT_SORT, 'Berfoto dulu'],
  ['latest', 'Terbaru'],
  ['rating', 'Rating tertinggi'],
  ['price', 'Harga terendah'],
  ['name', 'Nama A–Z'],
  ['featured', 'Pilihan Editor'],
];

export function directoryHref(opts: DirectoryOptions, state: DirectoryState, page: number) {
  const qs = new URLSearchParams();
  Object.entries(state).forEach(([k, v]) => {
    if (!v) return;
    if (opts.fixed && k in opts.fixed) return;
    if (k === 'sort' && v === DEFAULT_SORT) return;
    qs.set(k, String(v));
  });
  // Unfiltered pages are prebuilt at /<base>/halaman/<n> so crawlers can follow
  // them; filtered views stay client-side behind the query string.
  if (!qs.toString()) return page > 1 ? `${opts.basePath}/halaman/${page}` : opts.basePath;
  if (page > 1) qs.set('page', String(page));
  return `${opts.basePath}?${qs.toString()}`;
}

const TAMPILAN_KEY = 'foodmo:tampilan';

/** Heading, search, toolbar and results. Also rendered to HTML for the first page. */
export function DirectoryLayout({
  options,
  state,
  items,
  total,
  page,
  totalPages,
  loading = false,
  failed = false,
}: {
  options: DirectoryOptions;
  state: DirectoryState;
  items: ListingCardData[];
  total: number;
  page: number;
  totalPages: number;
  loading?: boolean;
  failed?: boolean;
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState(false);
  const [peta, setPeta] = useState(false);
  const [dipilih, setDipilih] = useState<string | null>(null);
  const panelPeta = useRef<HTMLDivElement>(null);

  // The map view is remembered for this visit, so page 2 opens the same way.
  useEffect(() => {
    try {
      setPeta(sessionStorage.getItem(TAMPILAN_KEY) === 'peta');
    } catch {
      // storage can be blocked; the grid is a fine default
    }
  }, []);
  const gantiTampilan = (v: boolean) => {
    setPeta(v);
    try {
      sessionStorage.setItem(TAMPILAN_KEY, v ? 'peta' : 'grid');
    } catch {
      // see above
    }
  };
  const lihatPeta = (id: string) => {
    setDipilih(id);
    gantiTampilan(true);
    // On narrow screens the map sits above the list, out of view.
    requestAnimationFrame(() => {
      if (window.innerWidth < 1024) panelPeta.current?.scrollIntoView({ block: 'start' });
    });
  };

  const href = (ubahan: Partial<DirectoryState>) => directoryHref(options, { ...state, ...ubahan }, 1);
  const buka = (ubahan: Partial<DirectoryState>) => router.push(href(ubahan), { scroll: false });
  const nama = (opsi: Option[], slug: string) => opsi.find((o) => o.slug === slug)?.name ?? slug;

  const tabs = options.tabKota ?? [];
  const tabAsing =
    tabs.length > 0 && state.city && !tabs.some((t) => t.slug === state.city)
      ? [{ slug: state.city, name: nama(options.cities, state.city) }]
      : [];

  type Filter = { teks: string; hapus: Partial<DirectoryState> };
  const kandidat: Array<Filter | false | ''> = [
    state.search && { teks: `“${state.search}”`, hapus: { search: '' } },
    !options.fixed?.category &&
      state.category && { teks: nama(options.categories, state.category), hapus: { category: '' } },
    !options.fixed?.city &&
      tabs.length === 0 &&
      state.city && { teks: nama(options.cities, state.city), hapus: { city: '' } },
    state.price && { teks: `Harga: ${PRICE_RANGE_LABEL[state.price] ?? state.price}`, hapus: { price: '' } },
    state.facility && { teks: state.facility, hapus: { facility: '' } },
  ];
  const filterAktif = kandidat.filter((f): f is Filter => Boolean(f));
  const jumlahFilter = [
    !options.fixed?.category && state.category,
    !options.fixed?.city && state.city,
    state.price,
    state.facility,
  ].filter(Boolean).length;

  const dari = (page - 1) * DEFAULT_PAGE_SIZE + 1;
  const angka = (n: number) => n.toLocaleString('id-ID');
  const keterangan = failed
    ? ''
    : loading
      ? 'Memuat hasil…'
      : items.length === 0
        ? '0 tempat'
        : `${angka(dari)}–${angka(dari + items.length - 1)} dari ${angka(total)} tempat`;

  const berpeta = items.filter((l) => l.coords);
  const terpilih = berpeta.find((l) => l.id === dipilih) ?? berpeta[0];
  const tombolTampilan = (aktif: boolean) =>
    `h-11 px-3.5 text-[15px] font-medium transition-colors ${aktif ? 'bg-navy text-white' : 'hover:text-aksen'}`;

  const cari = (
    <form
      key={state.search}
      action={options.basePath}
      method="get"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        buka({ search: String(new FormData(e.currentTarget).get('search') ?? '').trim() });
      }}
      className={options.heading ? 'lg:flex-1' : 'max-w-[640px]'}
    >
      <label htmlFor="cari-tempat" className="text-sm text-redup">
        Cari nama, area, kategori, atau fasilitas
      </label>
      <div className="mt-1 flex items-center border-b-2 border-navy">
        <input
          id="cari-tempat"
          type="search"
          name="search"
          defaultValue={state.search}
          placeholder={options.fixed ? 'Misalnya nama tempat atau jalan' : 'Misalnya soba atau Senopati'}
          className="h-14 min-w-0 flex-1 border-0 bg-transparent p-0 text-lg placeholder:text-redup"
        />
        <button type="submit" className="h-11 flex-none px-3 font-medium transition-colors hover:text-aksen">
          Cari
        </button>
      </div>
    </form>
  );

  return (
    <div>
      {options.heading ? (
        <div className="flex flex-col gap-x-12 gap-y-5 lg:flex-row lg:items-end">
          <div className="lg:flex-1">
            <p className="label-kecil mb-2">{options.heading.label}</p>
            <h1 className="judul-1 !text-[clamp(53px,5.88vw,84px)]">{options.heading.title}</h1>
          </div>
          {cari}
        </div>
      ) : (
        cari
      )}

      {options.kebutuhan && (
        <div
          role="group"
          aria-label="Sesuai kebutuhan"
          className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]"
        >
          {KEBUTUHAN.map((k) => {
            const aktif = state.facility === k.facility;
            return (
              <Link
                prefetch={false}
                scroll={false}
                key={k.facility}
                href={href({ facility: aktif ? '' : k.facility })}
                aria-current={aktif ? 'true' : undefined}
                className={`flex h-11 flex-none items-center px-3.5 text-[15px] font-medium transition-colors ${
                  aktif ? 'bg-navy text-white' : 'bg-chip hover:bg-garis'
                }`}
              >
                {k.label}
              </Link>
            );
          })}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-garis py-3.5">
        <button
          type="button"
          onClick={() => setDialog(true)}
          className="tombol-gelap !min-h-[44px] gap-2.5 !px-4 !text-[15px]"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h16M7 12h10M10 17h4" />
          </svg>
          Filter{jumlahFilter > 0 && ` (${jumlahFilter})`}
        </button>
        {tabs.length > 0 && (
          <div role="group" aria-label="Kota" className="flex flex-wrap gap-x-[18px]">
            {[{ slug: '', name: 'Semua kota' }, ...tabs, ...tabAsing].map((t) => (
              <Link
                prefetch={false}
                scroll={false}
                key={t.slug}
                href={href({ city: t.slug })}
                aria-current={state.city === t.slug ? 'true' : undefined}
                className={`flex h-11 items-center border-b-2 text-[15px] font-medium transition-colors ${
                  state.city === t.slug ? 'border-aksen' : 'border-transparent hover:text-aksen'
                }`}
              >
                {t.name}
              </Link>
            ))}
            <Link
              prefetch={false}
              href="/kota"
              className="flex h-11 items-center text-[15px] font-medium underline underline-offset-4 transition-colors hover:text-aksen"
            >
              Kota lain
            </Link>
          </div>
        )}
        <div className="flex flex-1 flex-wrap items-center justify-between gap-3 sm:justify-end">
          <select
            aria-label="Urutkan"
            value={state.sort}
            onChange={(e) => buka({ sort: e.target.value })}
            className="h-11 max-w-[212px] border-0 bg-chip px-2 text-[15px]"
          >
            {URUTAN.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <div role="group" aria-label="Tampilan" className="flex bg-chip">
            <button type="button" aria-pressed={peta} onClick={() => gantiTampilan(true)} className={tombolTampilan(peta)}>
              Peta
            </button>
            <button type="button" aria-pressed={!peta} onClick={() => gantiTampilan(false)} className={tombolTampilan(!peta)}>
              Grid
            </button>
          </div>
        </div>
      </div>

      <div className="mb-2 mt-3 flex min-h-[44px] flex-wrap items-center gap-x-3 gap-y-2">
        <p aria-live="polite" className="text-redup">
          {keterangan}
        </p>
        {filterAktif.map((f) => (
          <Link
            prefetch={false}
            scroll={false}
            key={f.teks}
            href={href(f.hapus)}
            aria-label={`Hapus filter ${f.teks}`}
            className="flex h-11 items-center bg-[#FBE9E2] px-3.5 text-[15px] font-medium text-[#8F2606]"
          >
            {f.teks} ×
          </Link>
        ))}
        {filterAktif.length > 0 && (
          <Link
            prefetch={false}
            scroll={false}
            href={options.basePath}
            className="flex h-11 items-center text-[15px] font-medium underline underline-offset-4 hover:text-aksen"
          >
            Reset semua
          </Link>
        )}
      </div>

      {failed ? (
        <div className="bg-lembut px-6 py-20 text-center">
          <p className="judul-2">Datanya gagal dimuat</p>
          <p className="mt-3 text-redup">Periksa koneksimu, lalu muat ulang halaman ini.</p>
        </div>
      ) : loading ? (
        <div className="min-h-[60vh]" />
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3.5 bg-lembut px-6 py-20 text-center">
          <h2 className="judul-2">Belum ada yang cocok</h2>
          <p className="max-w-[440px] text-redup">
            Coba hapus satu filter, atau ganti kotanya. Biasanya filter harga yang paling membatasi.
          </p>
          <Link prefetch={false} href={options.basePath} className="tombol-utama">
            Reset filter
          </Link>
        </div>
      ) : (
        <div className={peta ? 'grid items-start gap-x-8 gap-y-7 lg:grid-cols-[1.25fr,1fr]' : ''}>
          {peta && (
            <div ref={panelPeta} className="scroll-mt-4 lg:sticky lg:top-4 lg:order-last">
              {terpilih?.coords ? (
                <>
                  <div className="relative h-[260px] bg-chip lg:h-[min(600px,calc(100vh-190px))]">
                    <PetaTempat nama={terpilih.name} coords={terpilih.coords} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3.5 py-4">
                    <div className="min-w-0">
                      <p className="judul-3">{terpilih.name}</p>
                      <p className="text-[15px] text-redup">
                        {[terpilih.category?.name, terpilih.city?.name].filter(Boolean).join(', ')}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                      <a
                        href={googleMapsHref(terpilih.coords)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tombol-tautan !text-[15px]"
                      >
                        Google Maps
                      </a>
                      <Link
                        prefetch={false}
                        href={`/tempat-makan/${terpilih.slug}`}
                        className="tombol-utama !min-h-[44px] !px-4 !text-[15px]"
                      >
                        Lihat detail
                      </Link>
                    </div>
                  </div>
                </>
              ) : (
                <p className="bg-lembut px-5 py-16 text-center text-redup">
                  Tempat di halaman ini belum punya titik peta.
                </p>
              )}
            </div>
          )}
          <div
            className={`grid ${
              peta
                ? 'grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-10'
                : `gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 ${options.fixed?.category ? '' : 'xl:grid-cols-4'}`
            }`}
          >
            {items.map((l, i) => (
              <ListingCard
                key={l.id}
                listing={l}
                priority={i === 0}
                ringkas={peta}
                aktif={peta && l.id === terpilih?.id}
                onPeta={peta ? () => lihatPeta(l.id) : undefined}
              />
            ))}
          </div>
        </div>
      )}
      <AdsterraBanner className="mt-10 hidden lg:flex" />
      {!loading && !failed && (
        <Pagination page={page} totalPages={totalPages} buildHref={(p) => directoryHref(options, state, p)} />
      )}
      {dialog && (
        <FilterDialog
          options={options}
          state={state}
          onClose={() => setDialog(false)}
          onApply={buka}
        />
      )}
    </div>
  );
}
