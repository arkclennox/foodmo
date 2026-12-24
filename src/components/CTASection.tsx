import Link from 'next/link';

const BIAYA = [
  ['Biaya pendaftaran', 'Gratis'],
  ['Biaya bulanan', 'Tidak ada'],
  ['Komisi reservasi', 'Tidak ada'],
];

export function CTASection() {
  return (
    <section className="wadah pt-bagian">
      <div className="grid gap-x-[72px] gap-y-12 bg-navy p-[clamp(28px,5vw,72px)] text-white lg:grid-cols-[1.4fr,1fr]">
        <div className="flex flex-col gap-6">
          <h2 className="judul-1 !text-[clamp(47px,5.04vw,72px)]">Punya tempat makan? Daftarkan gratis.</h2>
          <p className="max-w-[480px] text-lg text-[#C9CDE2]">
            Tampil di direktori Foodmo dengan foto, menu, peta, dan kontak WhatsApp. Tidak ada biaya
            apa pun, sekarang atau nanti saat tamunya datang.
          </p>
          <div>
            <Link prefetch={false} href="/untuk-restoran" className="tombol-utama">
              Daftarkan tempatmu
            </Link>
          </div>
        </div>
        <div>
          <p className="text-[#C9CDE2]">Biaya mendaftar</p>
          <p className="mb-6 mt-1 font-judul text-[clamp(46px,5.12vw,69px)] font-semibold leading-none">Rp0</p>
          <dl>
            {BIAYA.map(([nama, nilai]) => (
              <div key={nama} className="flex justify-between gap-4 border-t border-[#3A4070] py-3">
                <dt className="text-[#C9CDE2]">{nama}</dt>
                <dd className="font-medium">{nilai}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
