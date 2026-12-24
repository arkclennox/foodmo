'use client';

import { gantiSimpan, useTersimpan } from '@/lib/tersimpan';

export function IkonHati({ isi = false }: { isi?: boolean }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill={isi ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
      className={isi ? 'text-aksen' : undefined}
    >
      <path d="M12 20.5C5 15.5 2.5 12 2.5 8.4A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 9.5 1.8c0 3.6-2.5 7.1-9.5 12.1Z" />
    </svg>
  );
}

/** Saves a place on this device. `teks` is the text version for the detail page. */
export function SimpanTombol({ slug, nama, teks = false }: { slug: string; nama: string; teks?: boolean }) {
  const aktif = useTersimpan().includes(slug);
  return (
    <button
      type="button"
      aria-pressed={aktif}
      aria-label={teks ? undefined : `Simpan ${nama}`}
      onClick={() => gantiSimpan(slug)}
      className={
        teks
          ? 'tombol-tautan !text-[15px]'
          : 'pointer-events-auto absolute right-2.5 top-2.5 grid h-11 w-11 place-items-center bg-white transition-colors hover:text-aksen'
      }
    >
      {teks ? aktif ? 'Tersimpan' : 'Simpan' : <IkonHati isi={aktif} />}
    </button>
  );
}
