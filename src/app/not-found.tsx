import Link from 'next/link';
import { TempatPilihan } from '@/components/TempatPilihan';

export default function NotFound() {
  return (
    <div className="wadah pt-[clamp(56px,7vw,104px)]">
      <p className="label-kecil mb-5">404 · Halaman tidak ditemukan</p>
      <h1 className="judul-1 max-w-[980px]">Sepertinya meja ini sudah dipesan orang lain.</h1>
      <p className="mb-7 mt-6 max-w-[460px] text-lg text-redup">
        Alamatnya salah ketik, atau tempatnya sudah tidak ada di daftar kami.
      </p>
      <div className="flex flex-wrap items-center gap-x-[26px] gap-y-2">
        <Link prefetch={false} href="/tempat-makan" className="tombol-utama">
          Jelajah tempat makan
        </Link>
        <Link prefetch={false} href="/" className="tombol-tautan">
          Kembali ke beranda
        </Link>
      </div>
      <TempatPilihan />
    </div>
  );
}
