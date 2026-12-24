import Image from 'next/image';
import Link from 'next/link';
import { PRICE_RANGE_LABEL } from '@/lib/constants';
import { summarizeHours } from '@/lib/opening-hours';
import { titleCase } from '@/lib/text';

export type BarisPeringkat = {
  id: string;
  name: string;
  slug: string;
  address: string;
  description: string;
  shortDescription: string | null;
  rating: number;
  priceRange: string | null;
  openingHours: string | null;
  featuredImageUrl: string | null;
  category?: { name: string } | null;
};

/** Numbered rows, in the same order as the page's ItemList structured data. */
export function DaftarPeringkat({ items }: { items: BarisPeringkat[] }) {
  return (
    <ol className="border-t border-garis">
      {items.map((item, idx) => {
        const hours = summarizeHours(item.openingHours);
        const price = item.priceRange ? (PRICE_RANGE_LABEL[item.priceRange] ?? item.priceRange) : null;
        const facts = [item.category && titleCase(item.category.name), price && `Harga: ${price}`].filter(Boolean);
        return (
          <li
            key={item.id}
            className="group relative flex items-start gap-[clamp(14px,2.5vw,36px)] border-b border-garis py-6 md:items-center"
          >
            <span className="hidden w-11 flex-none font-judul text-[43px] font-semibold leading-none text-aksen md:block">
              {idx + 1}
            </span>
            <div className="relative aspect-[4/3] w-[clamp(104px,17vw,220px)] flex-none overflow-hidden bg-chip">
              {item.featuredImageUrl ? (
                <Image
                  src={item.featuredImageUrl}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 104px, 220px"
                  className="object-cover"
                  loading="lazy"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-end p-2 font-judul text-base font-semibold leading-none text-redup md:p-3 md:text-2xl"
                >
                  <span className="line-clamp-2">{item.name}</span>
                </span>
              )}
            </div>
            <div className="grid min-w-0 flex-1 gap-x-8 gap-y-1.5 md:grid-cols-[minmax(0,3fr),minmax(0,1.5fr),54px] md:items-center">
              <div className="min-w-0">
                <h3 className="break-words font-judul text-[clamp(24px,2.56vw,33px)] font-semibold leading-tight tracking-[-0.008em] transition-colors group-hover:text-aksen">
                  <Link prefetch={false} href={`/tempat-makan/${item.slug}`} className="after:absolute after:inset-0">
                    {item.name}
                  </Link>
                </h3>
                <p className="mt-1 line-clamp-2 text-redup">{item.shortDescription || item.description}</p>
              </div>
              <div className="min-w-0 text-[15px] leading-[1.55]">
                {facts.length > 0 && <p>{facts.join(', ')}</p>}
                <p className="line-clamp-2 text-redup">{item.address}</p>
                {hours && <p className="hidden text-redup md:block">{hours}</p>}
              </div>
              {item.rating > 0 && (
                <p className="text-[15px] font-medium">
                  <span aria-hidden="true" className="text-aksen">
                    ★
                  </span>{' '}
                  <span className="sr-only">Rating </span>
                  {item.rating.toFixed(1).replace('.', ',')}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
