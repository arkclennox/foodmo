'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// The static site has no server of its own; `next dev` answers locally.
const API = `${process.env.NODE_ENV === 'development' ? '' : 'https://api.foodmo.id'}/api/reviews`;
const PER_HALAMAN = 10;

type Item = { id: string; name: string; rating: number; text: string; createdAt: string };
type Data = { count: number; average: number; stars: number[]; items: Item[] };

const angka = (n: number) => n.toLocaleString('id-ID');
const tanggal = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });

/** Visitor reviews of one place, loaded once the section comes near the screen. */
export function Ulasan({ slug, nama }: { slug: string; nama: string }) {
  const wadah = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Data | null>(null);
  const [gagal, setGagal] = useState(false);
  const [halaman, setHalaman] = useState(1);
  const [tulis, setTulis] = useState(false);

  const muat = useCallback(
    async (page: number) => {
      setGagal(false);
      try {
        const res = await fetch(`${API}?${new URLSearchParams({ listing: slug, page: String(page) })}`);
        const json = (await res.json()) as { success: boolean; data: Data };
        if (!json.success) throw new Error('reviews');
        setData((lama) =>
          page === 1 || !lama ? json.data : { ...json.data, items: [...lama.items, ...json.data.items] },
        );
        setHalaman(page);
      } catch {
        setGagal(true);
      }
    },
    [slug],
  );

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        void muat(1);
      },
      { rootMargin: '600px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [muat]);

  return (
    <div ref={wadah}>
      {data && data.count > 0 && (
        <>
          <div className="mb-9 flex flex-wrap items-center gap-x-12 gap-y-5">
            <div>
              <p className="font-judul text-[100px] font-semibold leading-[0.92] tracking-[-0.015em]">
                <span className="sr-only">Rata-rata </span>
                {data.average.toFixed(1).replace('.', ',')}
              </p>
              <p className="mt-1.5 text-[15px] text-redup">{angka(data.count)} ulasan</p>
            </div>
            <ul className="flex flex-[1_1_280px] flex-col gap-1.5 text-sm">
              {[5, 4, 3, 2, 1].map((b) => {
                const persen = Math.round((data.stars[b - 1] / data.count) * 100);
                return (
                  <li key={b} className="flex items-center gap-3">
                    <span className="w-2.5">
                      {b}
                      <span className="sr-only"> bintang</span>
                    </span>
                    <span aria-hidden="true" className="h-1.5 flex-1 bg-chip">
                      <span className="block h-full bg-navy" style={{ width: `${persen}%` }} />
                    </span>
                    <span className="w-9 text-right">{persen}%</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <ul className="mb-8 grid gap-x-6 gap-y-8 sm:grid-cols-2">
            {data.items.map((u) => (
              <li key={u.id} className="min-w-0 border-t border-navy pt-[18px]">
                <blockquote className="whitespace-pre-line break-words text-lg leading-[1.55]">“{u.text}”</blockquote>
                <p className="mt-3.5 text-[15px] text-redup">
                  <span className="font-medium text-navy">{u.name}</span>, <span aria-hidden="true">★ {u.rating}</span>
                  <span className="sr-only">{u.rating} dari 5 bintang</span>
                  <br />
                  {tanggal(u.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
      {data?.count === 0 && (
        <p className="mb-5 text-redup">Belum ada ulasan. Pernah makan di sini? Ceritamu bisa jadi yang pertama.</p>
      )}
      {gagal && (
        <p className="mb-5 text-redup">
          Ulasan belum bisa dimuat.{' '}
          <button type="button" onClick={() => muat(data ? halaman + 1 : 1)} className="underline underline-offset-4">
            Coba lagi
          </button>
        </p>
      )}
      {tulis ? (
        <Formulir slug={slug} nama={nama} />
      ) : (
        <div className="flex flex-wrap gap-x-7 gap-y-3">
          <button type="button" onClick={() => setTulis(true)} className="tombol-gelap">
            Tulis ulasan
          </button>
          {data && !gagal && data.count > halaman * PER_HALAMAN && (
            <button type="button" onClick={() => muat(halaman + 1)} className="tombol-tautan">
              Ulasan lainnya
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Formulir({ slug, nama }: { slug: string; nama: string }) {
  const [bintang, setBintang] = useState(0);
  const [status, setStatus] = useState<'isi' | 'kirim' | 'selesai'>('isi');
  const [pesan, setPesan] = useState('');

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setPesan('');
    setStatus('kirim');
    try {
      const res = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listing: slug,
          rating: bintang,
          name: fd.get('nama'),
          text: fd.get('ulasan'),
          website: fd.get('website'),
        }),
      });
      const json = (await res.json()) as { success: boolean; error?: { code: string; message: string } };
      if (json.success) {
        setStatus('selesai');
        return;
      }
      setPesan(
        json.error && json.error.code !== 'SERVER_ERROR' ? json.error.message : 'Ulasan belum terkirim. Coba lagi nanti.',
      );
    } catch {
      setPesan('Ulasan belum terkirim. Periksa koneksimu, lalu coba lagi.');
    }
    setStatus('isi');
  }

  if (status === 'selesai')
    return (
      <p role="status" className="bg-lembut p-6 text-lg">
        Terima kasih, ulasanmu sudah masuk. Kami periksa dulu sebelum ditampilkan.
      </p>
    );
  return (
    <form onSubmit={kirim} className="relative flex max-w-[660px] flex-col gap-6 bg-lembut p-[clamp(20px,3vw,40px)]">
      <h3 className="judul-3">Gimana makan di {nama}?</h3>
      <fieldset>
        <legend className="text-[15px] font-medium">Bintang</legend>
        <div className="-ml-2 flex">
          {[1, 2, 3, 4, 5].map((b) => (
            <label
              key={b}
              className={`relative grid h-12 w-11 cursor-pointer place-items-center text-[32px] leading-none has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-aksen ${
                b <= bintang ? 'text-aksen' : 'text-[#A9AEC6]'
              }`}
            >
              <input
                type="radio"
                name="bintang"
                value={b}
                required
                checked={b === bintang}
                onChange={() => setBintang(b)}
                aria-label={`${b} bintang`}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
              <span aria-hidden="true">★</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="ulasan-nama" className="text-[15px] font-medium">
          Nama
        </label>
        <input id="ulasan-nama" name="nama" required minLength={2} maxLength={60} autoComplete="name" className="isian" />
      </div>
      <div>
        <label htmlFor="ulasan-teks" className="text-[15px] font-medium">
          Ulasan
        </label>
        <textarea
          id="ulasan-teks"
          name="ulasan"
          required
          minLength={10}
          maxLength={1000}
          rows={4}
          placeholder="Pesan apa, rasanya gimana, tempatnya kayak apa"
          className="isian !h-auto py-3"
        />
      </div>
      {/* Bots fill in every field; people never see this one. */}
      <div aria-hidden="true" className="absolute left-0 top-0 h-px w-px overflow-hidden opacity-0">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {pesan && (
        <p role="alert" className="text-[15px] font-medium text-[#8F2606]">
          {pesan}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" disabled={status === 'kirim'} className="tombol-utama disabled:opacity-60">
          {status === 'kirim' ? 'Mengirim…' : 'Kirim ulasan'}
        </button>
        <p className="flex-[1_1_220px] text-sm text-redup">
          Nama dan ulasanmu tampil untuk umum setelah kami periksa.
        </p>
      </div>
    </form>
  );
}
