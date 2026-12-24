'use client';

import { useState } from 'react';
import Link from 'next/link';

export type Wilayah = {
  pulau: string;
  provinsi: string;
  kota: Array<{ name: string; slug: string; khas: string; count: number }>;
};

/** Every city is in the HTML; search and tabs only narrow down what is shown. */
export function CariKota({ wilayah }: { wilayah: Wilayah[] }) {
  const [cari, setCari] = useState('');
  const [pulau, setPulau] = useState('');
  const q = cari.trim().toLowerCase();
  const tampil = wilayah
    .filter((w) => q || !pulau || w.pulau === pulau)
    .map((w) => ({
      ...w,
      kota: w.kota.filter((k) => `${k.name} ${k.khas} ${w.provinsi}`.toLowerCase().includes(q)),
    }))
    .filter((w) => w.kota.length > 0);
  const tabs = ['', ...new Set(wilayah.map((w) => w.pulau))];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
        <h2 className="judul-2">Cari kotamu</h2>
        <label className="w-full text-sm text-redup md:max-w-[460px]">
          Nama kota, provinsi, atau makanan khas
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Misalnya Jember atau rawon"
            className="isian mt-1.5 placeholder:text-redup"
          />
        </label>
      </div>
      <div className="mt-6 border-b border-garis">
        <div
          role="group"
          aria-label="Pulau"
          className="-mx-5 flex gap-x-[26px] overflow-x-auto px-5 [scrollbar-width:none]"
        >
          {tabs.map((t) => {
            const aktif = !q && t === pulau;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={aktif}
                onClick={() => {
                  setPulau(t);
                  setCari('');
                }}
                className={`h-[46px] flex-none whitespace-nowrap border-b-2 font-medium transition-colors focus-visible:!-outline-offset-[3px] ${
                  aktif ? 'border-aksen' : 'border-transparent text-redup hover:text-navy'
                }`}
              >
                {t || 'Semua'}
              </button>
            );
          })}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {q ? `${tampil.reduce((n, w) => n + w.kota.length, 0)} kota cocok` : ''}
      </p>
      {tampil.map((w) => (
        <section
          key={w.provinsi}
          className="grid gap-x-10 gap-y-3.5 border-b border-garis py-6 lg:grid-cols-[220px,1fr]"
        >
          <h3 className="!font-sans text-[17px] font-medium leading-normal text-redup">{w.provinsi}</h3>
          <ul className="grid grid-cols-2 gap-x-5 gap-y-2 md:grid-cols-3 xl:grid-cols-4">
            {w.kota.map((k) => (
              <li key={k.slug} className="min-w-0">
                <Link prefetch={false} href={`/kota/${k.slug}`} className="group block min-h-[44px] py-1 leading-snug">
                  <span className="break-words text-lg font-medium transition-colors group-hover:text-aksen">{k.name}</span>
                  <span className="block text-sm text-redup">
                    {k.khas && <span className="block">{k.khas}</span>}
                    {k.count.toLocaleString('id-ID')} tempat
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {tampil.length === 0 && (
        <div className="py-16">
          <h3 className="judul-3">Kota itu belum ada di daftar</h3>
          <p className="mb-5 mt-2 max-w-[460px] text-redup">
            Tahu tempat makan enak di sana? Kasih tahu kami, nanti kami tambahkan. Gratis.
          </p>
          <Link prefetch={false} href="/contact" className="tombol-utama">
            Kirim info tempat
          </Link>
        </div>
      )}
    </>
  );
}
