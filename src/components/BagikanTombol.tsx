'use client';

import { useState } from 'react';

export function BagikanTombol({ judul }: { judul: string }) {
  const [disalin, setDisalin] = useState(false);
  const bagikan = async () => {
    const url = window.location.href.split(/[?#]/)[0];
    try {
      if (navigator.share) {
        await navigator.share({ title: judul, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setDisalin(true);
      setTimeout(() => setDisalin(false), 2500);
    } catch {
      // The visitor closed the share sheet, or the browser blocks the clipboard.
    }
  };
  return (
    <button type="button" onClick={bagikan} className="tombol-tautan !text-[15px]">
      <span aria-live="polite">{disalin ? 'Tautan disalin' : 'Bagikan'}</span>
    </button>
  );
}
