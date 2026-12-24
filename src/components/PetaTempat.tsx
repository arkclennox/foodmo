/** Google map centred on one place. Render it only once someone asks for it. */
export function PetaTempat({ nama, coords }: { nama: string; coords: [number, number] }) {
  return (
    <iframe
      loading="lazy"
      key={coords.join()}
      title={`Peta lokasi ${nama}`}
      src={`https://maps.google.com/maps?q=${coords[0]},${coords[1]}&z=16&output=embed`}
      className="absolute inset-0 h-full w-full border-0"
      referrerPolicy="no-referrer-when-downgrade"
    />
  );
}

export const googleMapsHref = (coords: [number, number]) =>
  `https://www.google.com/maps/search/?api=1&query=${coords[0]},${coords[1]}`;
