'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ListingCard, type ListingCardData } from './ListingCard';

export type KotaTab = { name: string; slug: string; places: ListingCardData[] };

/** Every panel is in the HTML; the tabs only choose which one is visible. */
export function KotaTabs({ label, title, cities }: { label: string; title: string; cities: KotaTab[] }) {
  const [active, setActive] = useState(cities[0]?.slug);
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <p className="label-kecil mb-2.5">{label}</p>
          <h2 className="judul-2">{title}</h2>
        </div>
        <div role="group" aria-label="Pilih kota" className="flex flex-wrap gap-x-6">
          {cities.map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={c.slug === active}
              onClick={() => setActive(c.slug)}
              className={`h-[46px] border-b-2 text-[17px] font-medium transition-colors ${
                c.slug === active ? 'border-aksen' : 'border-transparent text-redup hover:text-navy'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
      {cities.map((c) => (
        <div key={c.slug} hidden={c.slug !== active}>
          <div className="-mx-5 grid grid-flow-col gap-5 auto-cols-[min(300px,82vw)] overflow-x-auto px-5 py-1 [scrollbar-width:none] md:mx-0 md:grid-flow-row md:auto-cols-auto md:grid-cols-3 md:gap-y-10 md:overflow-visible md:px-0">
            {c.places.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
          <p className="mt-6">
            <Link prefetch={false} href={`/kota/${c.slug}`} className="tombol-tautan">
              Lihat semua tempat di {c.name}
            </Link>
          </p>
        </div>
      ))}
    </>
  );
}
