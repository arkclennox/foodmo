export type Tempat = { nama: string; alamat: string; coords: [number, number] | null };

/** Places without coordinates are looked up by Google Maps itself, by name and address. */
const cari = ({ nama, alamat, coords }: Tempat) =>
  encodeURIComponent(coords ? coords.join() : [nama, alamat].filter(Boolean).join(', '));

export const petaSrc = (tempat: Tempat) =>
  `https://maps.google.com/maps?q=${cari(tempat)}&z=16&output=embed`;

/** Google map centred on one place. Render it only once someone asks for it. */
export function PetaTempat(tempat: Tempat) {
  const src = petaSrc(tempat);
  return (
    <iframe
      loading="lazy"
      key={src}
      title={`Peta lokasi ${tempat.nama}`}
      src={src}
      className="absolute inset-0 h-full w-full border-0"
      referrerPolicy="no-referrer-when-downgrade"
    />
  );
}

export const googleMapsHref = (tempat: Tempat) =>
  `https://www.google.com/maps/search/?api=1&query=${cari(tempat)}`;

export const ruteHref = (tempat: Tempat) =>
  `https://www.google.com/maps/dir/?api=1&destination=${cari(tempat)}`;
