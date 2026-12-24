'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DeleteButton } from './DeleteButton';

export function ReviewActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function ubah(baru: 'approved' | 'rejected') {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: baru }),
      });
      if (!res.ok) alert('Gagal menyimpan. Coba lagi.');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status !== 'approved' && (
        <button type="button" disabled={busy} onClick={() => ubah('approved')} className="btn-primary">
          Tayangkan
        </button>
      )}
      {status !== 'rejected' && (
        <button type="button" disabled={busy} onClick={() => ubah('rejected')} className="btn-ghost">
          {status === 'approved' ? 'Sembunyikan' : 'Tolak'}
        </button>
      )}
      <DeleteButton endpoint={`/api/admin/reviews/${id}`} confirmText="Hapus ulasan ini selamanya?" />
    </div>
  );
}
