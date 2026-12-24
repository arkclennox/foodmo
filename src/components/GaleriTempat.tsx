'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

/** One large photo with up to two beside it; any of them opens the full-screen viewer. */
export function GaleriTempat({ images, title }: { images: string[]; title: string }) {
  const [buka, setBuka] = useState<number | null>(null);
  const samping = images.slice(1, 3);
  const foto = (src: string, i: number, className: string) => (
    <button
      key={src}
      type="button"
      onClick={() => setBuka(i)}
      aria-label={`Perbesar foto ${i + 1} ${title}`}
      className={`relative block min-w-0 overflow-hidden bg-chip focus-visible:!-outline-offset-[3px] ${className}`}
    >
      <Image
        src={src}
        alt={i === 0 ? title : `${title} - foto ${i + 1}`}
        fill
        sizes={i === 0 ? '(max-width: 768px) 100vw, 66vw' : '(max-width: 768px) 50vw, 33vw'}
        className="object-cover"
        priority={i === 0}
        loading={i === 0 ? undefined : 'lazy'}
      />
    </button>
  );
  return (
    <div className="relative">
      <div
        className={`grid gap-2 ${samping.length > 0 ? 'md:h-[clamp(280px,38vw,540px)] md:grid-cols-[2fr,1fr]' : ''}`}
      >
        {foto(images[0], 0, samping.length > 0 ? 'h-[280px] md:h-auto' : 'h-[clamp(280px,38vw,540px)] w-full')}
        {samping.length > 0 && (
          <div className={`grid gap-2 md:grid-cols-1 ${samping.length === 2 ? 'grid-cols-2' : ''}`}>
            {samping.map((s, i) => foto(s, i + 1, 'h-[160px] md:h-auto'))}
          </div>
        )}
      </div>
      {images.length > 3 && (
        <button
          type="button"
          onClick={() => setBuka(0)}
          className="absolute bottom-3 right-3 h-11 bg-white px-3.5 text-[15px] font-medium transition-colors hover:text-aksen"
        >
          Lihat {images.length} foto
        </button>
      )}
      {buka !== null && (
        <Layar images={images} title={title} awal={buka} onClose={() => setBuka(null)} />
      )}
    </div>
  );
}

function Layar({
  images,
  title,
  awal,
  onClose,
}: {
  images: string[];
  title: string;
  awal: number;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(awal);
  const geser = (n: number) => setI((v) => (v + n + images.length) % images.length);
  useEffect(() => {
    ref.current?.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, []);
  const tombol = 'h-11 min-w-[44px] px-3 text-[15px] font-medium hover:underline underline-offset-4';
  return (
    <dialog
      ref={ref}
      aria-label={`Foto ${title}`}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') geser(1);
        if (e.key === 'ArrowLeft') geser(-1);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-navy p-0 text-white"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between py-2 pl-5 pr-2">
          <p aria-live="polite" className="text-[15px]">
            {i + 1} dari {images.length}
          </p>
          <button type="button" onClick={() => ref.current?.close()} className={tombol}>
            Tutup
          </button>
        </div>
        <div className="relative min-h-0 flex-1">
          <Image
            key={images[i]}
            src={images[i]}
            alt={`${title} - foto ${i + 1} dari ${images.length}`}
            fill
            sizes="100vw"
            className="object-contain"
          />
        </div>
        {images.length > 1 && (
          <div className="flex justify-between px-2 py-2">
            <button type="button" onClick={() => geser(-1)} className={tombol}>
              Sebelumnya
            </button>
            <button type="button" onClick={() => geser(1)} className={tombol}>
              Berikutnya
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
