import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumb } from '@/components/Breadcrumb';
import { buildMetadata } from '@/lib/seo';
import { ContactForm } from '@/components/ContactForm';

export const metadata: Metadata = buildMetadata({
  title: 'Kontak',
  description: 'Hubungi tim FoodMo untuk kerja sama, pendaftaran listing, koreksi data, atau pertanyaan umum.',
  path: '/contact',
});

export default function ContactPage() {
  return (
    <div className="wadah pt-5">
      <Breadcrumb items={[{ label: 'Beranda', href: '/' }, { label: 'Kontak' }]} />
      <header className="flex flex-col justify-between gap-x-12 gap-y-5 pb-12 pt-3 lg:flex-row lg:items-end">
        <h1 className="judul-1">Hubungi Kami</h1>
        <p className="max-w-[460px] text-lg leading-[1.6] text-redup">
          Mau mendaftarkan tempat makan, membetulkan data, atau sekadar bertanya? Isi form ini atau kirim
          email langsung. Biasanya kami balas dalam 1–3 hari kerja.
        </p>
      </header>
      <div className="grid items-start gap-x-[clamp(40px,7vw,104px)] gap-y-12 lg:grid-cols-[1fr,360px]">
        <ContactForm />
        <aside className="divide-y divide-garis border-y border-garis">
          <div className="py-5">
            <div className="mb-1 font-medium">Email Umum</div>
            <a href="mailto:hello@foodmo.id" className="font-medium underline underline-offset-4 transition-colors hover:text-aksen">
              hello@foodmo.id
            </a>
            <p className="mt-1 text-[15px] text-redup">
              Pertanyaan umum, saran, atau pendaftaran listing tempat makan.
            </p>
          </div>
          <div className="py-5">
            <div className="mb-1 font-medium">Koreksi Data</div>
            <a href="mailto:hello@foodmo.id?subject=Koreksi%20Data" className="font-medium underline underline-offset-4 transition-colors hover:text-aksen">
              hello@foodmo.id
            </a>
            <p className="mt-1 text-[15px] text-redup">
              Subjek: &quot;Koreksi Data&quot;. Lihat{' '}
              <Link prefetch={false} href="/koreksi-data" className="font-medium underline underline-offset-4 transition-colors hover:text-aksen">
                kebijakan koreksi
              </Link>{' '}
              untuk detail.
            </p>
          </div>
          <div className="py-5">
            <div className="mb-1 font-medium">Kerja Sama</div>
            <p className="text-[15px] text-redup">
              Terbuka untuk kerja sama konten dan pemasangan iklan kuliner yang relevan. {' '}
              <Link
                prefetch={false}
                href="/untuk-restoran"
                className="font-medium underline underline-offset-4 transition-colors hover:text-aksen"
              >
                Mendaftarkan tempat makan
              </Link>{' '}
              selalu gratis.
            </p>
          </div>
          <div className="py-5">
            <div className="mb-1 font-medium">Privasi & Hukum</div>
            <p className="text-[15px] text-redup">
              Permintaan terkait data pribadi tunduk pada{' '}
              <Link prefetch={false} href="/privacy-policy" className="font-medium underline underline-offset-4 transition-colors hover:text-aksen">
                kebijakan privasi
              </Link>{' '}
              dan{' '}
              <Link prefetch={false} href="/terms-of-service" className="font-medium underline underline-offset-4 transition-colors hover:text-aksen">
                syarat &amp; ketentuan
              </Link>
              .
            </p>
          </div>
          <div className="py-5">
            <div className="mb-1 font-medium">Lokasi</div>
            <p className="text-[15px] text-redup">Indonesia (operasi remote).</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
