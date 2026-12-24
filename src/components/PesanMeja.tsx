'use client';

import { useEffect, useState } from 'react';
import type { JamPerHari } from '@/lib/opening-hours';

const JAM = ['10.00', '11.30', '12.00', '12.30', '13.00', '17.30', '18.00', '18.30', '19.00', '19.30', '20.00', '20.30'];
const menit = (jam: string) => Number(jam.slice(0, 2)) * 60 + Number(jam.slice(3));
const MAKS_ORANG = 30;

/**
 * Writes the reservation message and opens the place's own WhatsApp. It never
 * says a table is free: only the place can answer that.
 */
export function PesanMeja({ nama, nomor, jam }: { nama: string; nomor: string; jam: JamPerHari }) {
  const [orang, setOrang] = useState(2);
  const [tanggal, setTanggal] = useState('');
  const [pukul, setPukul] = useState('');
  const [galat, setGalat] = useState('');
  // Filled in the browser: the page itself was built on an earlier day.
  const [kini, setKini] = useState<{ tanggal: string; menit: number } | null>(null);
  useEffect(() => {
    const d = new Date();
    setKini({ tanggal: d.toLocaleDateString('en-CA'), menit: d.getHours() * 60 + d.getMinutes() });
  }, []);

  const hari = tanggal ? new Date(`${tanggal}T12:00:00`) : null;
  const rentang = hari ? jam[hari.getDay()] : null;
  const bisa = (j: string) => {
    const m = menit(j);
    if (kini && tanggal === kini.tanggal && m <= kini.menit) return false;
    // Hours past midnight are stored as 24:00+.
    return !rentang || rentang.some(([a, b]) => (m >= a && m < b) || (m + 1440 >= a && m + 1440 < b));
  };

  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hari) return setGalat('Pilih tanggalnya dulu.');
    if (kini && tanggal < kini.tanggal) return setGalat('Tanggalnya sudah lewat.');
    if (!pukul || !bisa(pukul)) return setGalat('Pilih jam kedatangan dulu.');
    setGalat('');
    const kapan = hari.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const pesan = `Halo ${nama}, saya mau pesan meja untuk ${orang} orang, ${kapan}, jam ${pukul}. Apakah bisa? Saya lihat kontaknya di foodmo.id.`;
    window.open(`https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`, '_blank', 'noopener');
  };
  const tombolJumlah =
    'h-11 w-11 bg-white text-[22px] leading-none transition-colors hover:text-aksen disabled:text-redup/50';

  return (
    <form noValidate onSubmit={kirim} className="flex flex-col gap-5 bg-lembut p-6">
      <div>
        <h2 className="judul-2 !text-[33px]">Pesan meja</h2>
        <p className="mt-1 text-[15px] text-redup">Pesannya langsung ke WhatsApp tempat ini, tanpa akun.</p>
      </div>
      <div className="flex items-center justify-between">
        <span>Jumlah orang</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Kurangi orang"
            disabled={orang <= 1}
            onClick={() => setOrang(orang - 1)}
            className={tombolJumlah}
          >
            −
          </button>
          <span aria-live="polite" className="w-10 text-center text-[19px] font-medium">
            {orang}
          </span>
          <button
            type="button"
            aria-label="Tambah orang"
            disabled={orang >= MAKS_ORANG}
            onClick={() => setOrang(orang + 1)}
            className={tombolJumlah}
          >
            +
          </button>
        </div>
      </div>
      <label>
        Tanggal
        <input
          type="date"
          min={kini?.tanggal}
          value={tanggal}
          onChange={(e) => {
            setTanggal(e.target.value);
            setGalat('');
          }}
          className="isian"
        />
      </label>
      <div role="group" aria-label="Jam kedatangan">
        <p className="mb-1.5">Jam kedatangan</p>
        <div className="grid grid-cols-4 gap-1.5">
          {JAM.map((j) => (
            <button
              key={j}
              type="button"
              aria-pressed={j === pukul}
              disabled={!bisa(j)}
              onClick={() => {
                setPukul(j);
                setGalat('');
              }}
              className={`h-11 text-[15px] transition-colors disabled:bg-transparent disabled:text-redup/60 disabled:line-through ${
                j === pukul ? 'bg-navy text-white' : 'bg-white hover:text-aksen'
              }`}
            >
              {j}
            </button>
          ))}
        </div>
      </div>
      {galat && (
        <p role="alert" className="font-medium text-[#B3300A]">
          {galat}
        </p>
      )}
      <button type="submit" className="tombol-utama w-full">
        Pesan lewat WhatsApp
      </button>
      <p className="text-sm text-redup">Ada tidaknya meja dijawab langsung oleh tempatnya.</p>
    </form>
  );
}
