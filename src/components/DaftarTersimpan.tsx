'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ListingCard, type ListingCardData } from './ListingCard';
import { rowToCard } from '@/lib/listing-index';
import { loadListingIndex } from '@/lib/load-listing-index';
import { useTersimpan } from '@/lib/tersimpan';

export function DaftarTersimpan() {
  const slugs = useTersimpan();
  const [semua, setSemua] = useState<Map<string, ListingCardData> | null>(null);
  const [gagal, setGagal] = useState(false);
  const [siap, setSiap] = useState(false);
  const ada = slugs.length > 0;

  useEffect(() => setSiap(true), []);
  useEffect(() => {
    if (!ada) return;
    let batal = false;
    loadListingIndex()
      .then((index) => {
        if (!batal) setSemua(new Map(index.rows.map((r) => [r[1], rowToCard(index, r)])));
      })
      .catch(() => !batal && setGagal(true));
    return () => {
      batal = true;
    };
  }, [ada]);

  if (!siap) return <div className="min-h-[40vh]" />;
  if (!ada)
    return (
      <div className="flex flex-col items-center gap-3.5 bg-lembut px-6 py-20 text-center">
        <h2 className="judul-2">Belum ada yang disimpan</h2>
        <p className="max-w-[440px] text-redup">Tekan tombol hati di foto tempat makan, nanti tempatnya muncul di sini.</p>
        <Link prefetch={false} href="/tempat-makan" className="tombol-utama">
          Jelajah tempat makan
        </Link>
      </div>
    );
  if (gagal) return <p className="bg-lembut px-6 py-20 text-center">Daftarnya gagal dimuat. Muat ulang halaman ini.</p>;
  if (!semua) return <div className="min-h-[40vh]" />;
  const tempat = slugs.map((s) => semua.get(s)).filter((l): l is ListingCardData => Boolean(l));
  return (
    <>
      <p aria-live="polite" className="mb-5 text-redup">
        {tempat.length} tempat
      </p>
      <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {tempat.map((l) => (
          <ListingCard key={l.slug} listing={l} />
        ))}
      </div>
    </>
  );
}
