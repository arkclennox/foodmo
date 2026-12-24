'use client';

import { useState } from 'react';
import Image from 'next/image';
import { PetaTempat } from './PetaTempat';

/** Photo with a Foto/Peta switch. */
export function FotoPeta({
  nama,
  foto,
  alamat,
  coords,
}: {
  nama: string;
  foto: string;
  alamat: string;
  coords: [number, number] | null;
}) {
  const [peta, setPeta] = useState(false);
  const tombol = (aktif: boolean) =>
    `h-11 px-3.5 text-[15px] font-medium transition-colors ${aktif ? 'bg-navy text-white' : 'hover:text-aksen'}`;
  return (
    <div className="relative h-full min-h-[clamp(320px,40vw,560px)] overflow-hidden bg-chip">
      {peta ? (
        <PetaTempat nama={nama} alamat={alamat} coords={coords} />
      ) : (
        <Image src={foto} alt={nama} fill sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover" loading="lazy" />
      )}
      <div role="group" aria-label="Tampilan" className="absolute bottom-4 left-4 flex bg-white p-1">
        <button type="button" aria-pressed={!peta} onClick={() => setPeta(false)} className={tombol(!peta)}>
          Foto
        </button>
        <button type="button" aria-pressed={peta} onClick={() => setPeta(true)} className={tombol(peta)}>
          Peta
        </button>
      </div>
    </div>
  );
}
