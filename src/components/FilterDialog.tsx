'use client';

import { useEffect, useRef, useState } from 'react';
import type { DirectoryOptions } from './DirectoryLayout';
import { PRICE_RANGES, PRICE_RANGE_LABEL } from '@/lib/constants';
import { queryIndex, type DirectoryState, type ListingIndex } from '@/lib/listing-index';
import { loadListingIndex } from '@/lib/load-listing-index';

type Pilihan = Pick<DirectoryState, 'category' | 'city' | 'price' | 'facility'>;
const KOSONG: Pilihan = { category: '', city: '', price: '', facility: '' };

/**
 * Filter window. A native <dialog> keeps the keyboard inside it and closes with
 * Escape. The button counts the matching places before anything is applied.
 */
export function FilterDialog({
  options,
  state,
  onApply,
  onClose,
}: {
  options: DirectoryOptions;
  state: DirectoryState;
  onApply: (next: DirectoryState) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pilihan, setPilihan] = useState<Pilihan>({
    category: state.category,
    city: state.city,
    price: state.price,
    facility: state.facility,
  });
  const [index, setIndex] = useState<ListingIndex | null>(null);

  useEffect(() => {
    ref.current?.showModal();
    document.documentElement.style.overflow = 'hidden';
    let alive = true;
    loadListingIndex()
      .then((d) => alive && setIndex(d))
      .catch(() => undefined); // the button then simply shows no number
    return () => {
      alive = false;
      document.documentElement.style.overflow = '';
    };
  }, []);

  // close() also hands the focus back to the Filter button, then fires onClose.
  const tutup = () => ref.current?.close();

  const next: DirectoryState = { ...state, ...pilihan };
  const jumlah = index ? queryIndex(index, next, 1, 1).total : null;
  const ubah = (k: keyof Pilihan) => (e: { target: { value: string } }) =>
    setPilihan((p) => ({ ...p, [k]: e.target.value }));

  const pilih = (
    k: 'category' | 'city' | 'facility',
    label: string,
    semua: string,
    opsi: Array<{ slug: string; name: string }>,
  ) => (
    <label className="block text-[17px] font-medium">
      {label}
      <select value={pilihan[k]} onChange={ubah(k)} className="isian mt-1 font-normal">
        <option value="">{semua}</option>
        {opsi.map((o) => (
          <option key={o.slug} value={o.slug}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby="judul-filter"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && tutup()}
      className="mb-0 max-h-[88dvh] w-full max-w-none overflow-hidden p-0 text-navy backdrop:bg-[rgba(1,8,60,0.45)] md:mb-auto md:max-w-[820px]"
    >
      <form
        className="flex max-h-[88dvh] flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          tutup();
          onApply(next);
        }}
      >
        <div className="flex items-center justify-between border-b border-garis py-3.5 pl-5 pr-3 md:pl-7">
          <h2 id="judul-filter" className="judul-3">
            Filter
          </h2>
          <button
            type="button"
            aria-label="Tutup filter"
            onClick={tutup}
            className="h-11 w-11 text-[26px] leading-none transition-colors hover:text-aksen"
          >
            ×
          </button>
        </div>
        <div className="grid flex-1 gap-x-12 gap-y-7 overflow-y-auto px-5 py-6 md:grid-cols-2 md:px-7">
          {!options.hideCategory && pilih('category', 'Kategori', 'Semua kategori', options.categories)}
          {!options.hideCity && pilih('city', 'Kota', 'Semua kota', options.cities)}
          {pilih(
            'facility',
            'Fasilitas dan suasana',
            'Semua',
            // A value from a link may be too rare for the list; keep it selectable.
            (pilihan.facility && !options.facilities.includes(pilihan.facility)
              ? [pilihan.facility, ...options.facilities]
              : options.facilities
            ).map((f) => ({ slug: f, name: f })),
          )}
          <fieldset className="min-w-0">
            <legend className="text-[17px] font-medium">Harga</legend>
            <div className="mt-1 grid grid-cols-2 gap-x-4">
              {['', ...PRICE_RANGES].map((p) => (
                <label key={p} className="flex min-h-[44px] cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name="price"
                    value={p}
                    checked={pilihan.price === p}
                    onChange={ubah('price')}
                    className="h-[19px] w-[19px] accent-aksen"
                  />
                  {p ? PRICE_RANGE_LABEL[p] : 'Semua harga'}
                </label>
              ))}
            </div>
            <p className="mt-1 text-sm text-redup">Belum semua tempat punya data harga.</p>
          </fieldset>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-garis px-5 py-3.5 md:px-7">
          <button
            type="button"
            onClick={() =>
              setPilihan({ ...KOSONG, ...options.fixed })
            }
            className="tombol-tautan"
          >
            Reset
          </button>
          <button type="submit" className="tombol-utama">
            {jumlah === null ? 'Tampilkan hasil' : `Tampilkan ${jumlah.toLocaleString('id-ID')} tempat`}
          </button>
        </div>
      </form>
    </dialog>
  );
}
