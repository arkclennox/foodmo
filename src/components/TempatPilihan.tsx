'use client';

import { useEffect, useState } from 'react';
import { ListingCard, type ListingCardData } from './ListingCard';

/**
 * Editor's picks for the 404 page, loaded in the browser: Next.js copies the
 * 404 content into every exported page, so the cards must stay out of the HTML.
 */
export function TempatPilihan() {
  const [items, setItems] = useState<ListingCardData[]>([]);

  useEffect(() => {
    let batal = false;
    fetch('/data/pilihan.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((d: ListingCardData[]) => !batal && setItems(d))
      .catch(() => {}); // Without the cards the page still works.
    return () => {
      batal = true;
    };
  }, []);

  if (items.length === 0) return null;
  return (
    <section className="mt-[72px]">
      <h2 className="judul-3 mb-5">Yang mejanya masih ada</h2>
      <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((l) => (
          <ListingCard key={l.id} listing={l} />
        ))}
      </div>
    </section>
  );
}
