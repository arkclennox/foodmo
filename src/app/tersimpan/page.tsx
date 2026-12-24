import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/Breadcrumb';
import { DaftarTersimpan } from '@/components/DaftarTersimpan';
import { KepalaHalaman } from '@/components/KepalaHalaman';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata({
  title: 'Tempat Tersimpan',
  description: 'Tempat makan yang kamu simpan di Foodmo.',
  path: '/tersimpan',
  noindex: true, // different for every visitor
});

export default function TersimpanPage() {
  return (
    <div className="wadah pt-5">
      <Breadcrumb items={[{ label: 'Beranda', href: '/' }, { label: 'Tersimpan' }]} />
      <KepalaHalaman label="Tersimpan" title="Mau ke sini nanti">
        <p>Disimpan di perangkat ini saja, tanpa akun. Kalau data browser dihapus, daftarnya ikut hilang.</p>
      </KepalaHalaman>
      <DaftarTersimpan />
    </div>
  );
}
