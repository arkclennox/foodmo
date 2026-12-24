'use client';

import Link from 'next/link';
import { useState } from 'react';
import { nomorWhatsapp } from '@/lib/whatsapp';

const EMAIL = 'hello@foodmo.id';
const KEPERLUAN = ['Daftarkan tempat baru', 'Perbarui data', 'Klaim kepemilikan'] as const;
const KATEGORI = [
  'Restoran',
  'Kafe',
  'Rumah Makan',
  'Warung Makan',
  'Kedai Kopi',
  'Seafood',
  'Bakso',
  'Mie Ayam',
  'Lainnya',
];

/** Like ContactForm: the static site cannot receive data, so the form writes an email. */
export function FormulirRestoran({ kota }: { kota: string[] }) {
  const [keperluan, setKeperluan] = useState<string>(KEPERLUAN[0]);
  const [pesan, setPesan] = useState('');
  const [disalin, setDisalin] = useState(false);
  const baru = keperluan === KEPERLUAN[0];

  function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const isi = (nama: string) => String(fd.get(nama) ?? '').trim();
    const baris = [
      ['Keperluan', keperluan],
      ['Nama pemilik', isi('pemilik')],
      ['Nama tempat', isi('tempat')],
      ['Kota', isi('kota')],
      ['Kategori', isi('kategori')],
      ['WhatsApp', isi('whatsapp')],
      ['Alamat atau tautan Maps', isi('alamat')],
      ['Catatan', isi('catatan')],
    ];
    const teks = baris
      .filter(([, nilai]) => nilai)
      .map(([nama, nilai]) => `${nama}: ${nilai}`)
      .join('\n');
    setPesan(teks);
    setDisalin(false);
    const subjek = `${keperluan}: ${isi('tempat')}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subjek)}&body=${encodeURIComponent(teks)}`;
  }

  const label = 'block text-[15px]';
  return (
    <form onSubmit={kirim} className="flex flex-col gap-[18px]">
      <h2 className="judul-2 mb-1.5">Daftarkan tempatmu, gratis</h2>
      <div className="grid gap-x-3 gap-y-[18px] sm:grid-cols-2">
        <label className={label}>
          Keperluan
          <select value={keperluan} onChange={(e) => setKeperluan(e.target.value)} className="isian">
            {KEPERLUAN.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          Nama pemilik
          <input name="pemilik" required autoComplete="name" className="isian" />
        </label>
        <label className={label}>
          Nama tempat
          <input name="tempat" required className="isian" />
        </label>
        <label className={label}>
          Kota
          {/* Free text with suggestions: a new place may be in a city that is not listed yet. */}
          <input name="kota" required list="daftar-kota" autoComplete="off" className="isian" />
          <datalist id="daftar-kota">
            {kota.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
        </label>
        <label className={label}>
          Kategori
          <select name="kategori" className="isian">
            {KATEGORI.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          Nomor WhatsApp
          <input
            name="whatsapp"
            type="tel"
            required
            autoComplete="tel"
            placeholder="08xx xxxx xxxx"
            onChange={(e) => {
              const { value } = e.target;
              e.target.setCustomValidity(
                value && !nomorWhatsapp(value) ? 'Tulis nomor yang lengkap, misalnya 0812 3456 7890.' : '',
              );
            }}
            className="isian placeholder:text-redup"
          />
        </label>
      </div>
      <label className={label}>
        Alamat atau tautan Google Maps{!baru && ' (opsional)'}
        <input name="alamat" required={baru} className="isian" />
      </label>
      <label className={label}>
        {baru ? 'Catatan (opsional)' : 'Apa yang perlu diubah?'}
        <textarea name="catatan" rows={3} required={!baru} className="isian !h-[104px] resize-y py-3" />
      </label>
      {!baru && (
        <p className="text-[15px] text-redup">
          Kami mungkin meminta bukti. Lihat{' '}
          <Link prefetch={false} href="/koreksi-data" className="font-medium text-navy underline underline-offset-4">
            kebijakan koreksi data
          </Link>
          .
        </p>
      )}
      <button type="submit" className="tombol-utama w-full">
        Kirim lewat email
      </button>
      <p className="text-sm text-redup">
        Tombol ini membuka aplikasi emailmu dengan pesan yang sudah terisi. Kamu tinggal menekan kirim.
      </p>
      {pesan && (
        <div role="status" className="border-t border-garis pt-4">
          <p>
            Aplikasi emailnya tidak terbuka? Salin isinya, lalu kirim ke{' '}
            <a href={`mailto:${EMAIL}`} className="font-medium underline underline-offset-4">
              {EMAIL}
            </a>
            .
          </p>
          <button
            type="button"
            onClick={() =>
              navigator.clipboard.writeText(pesan).then(
                () => setDisalin(true),
                () => setDisalin(false),
              )
            }
            className="tombol-tautan"
          >
            {disalin ? 'Sudah disalin' : 'Salin isi pesan'}
          </button>
        </div>
      )}
    </form>
  );
}
