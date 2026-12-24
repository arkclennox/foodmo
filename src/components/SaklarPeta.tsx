'use client';

import { useState } from 'react';
import { PetaTempat } from './PetaTempat';

/**
 * Foto/Peta switch laid over a card's photo. It sits next to the card's link,
 * not inside it, and the map only loads once someone presses "Peta".
 */
export function SaklarPeta({
  nama,
  alamat,
  coords,
}: {
  nama: string;
  alamat: string;
  coords: [number, number] | null;
}) {
  const [peta, setPeta] = useState(false);
  const tombol = (aktif: boolean) =>
    `h-11 px-3 text-sm font-medium transition-colors md:h-9 ${aktif ? 'bg-navy text-white' : 'hover:text-aksen'}`;
  return (
    <>
      {peta && (
        <div className="pointer-events-auto absolute inset-0 bg-chip">
          <PetaTempat nama={nama} alamat={alamat} coords={coords} />
        </div>
      )}
      <div
        role="group"
        aria-label={`Tampilan ${nama}`}
        className="pointer-events-auto absolute bottom-2.5 left-2.5 flex bg-white p-[3px]"
      >
        <button type="button" aria-pressed={!peta} onClick={() => setPeta(false)} className={tombol(!peta)}>
          Foto
        </button>
        <button type="button" aria-pressed={peta} onClick={() => setPeta(true)} className={tombol(peta)}>
          Peta
        </button>
      </div>
    </>
  );
}
