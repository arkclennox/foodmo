import Link from 'next/link';
import Image from 'next/image';
import { PRICE_RANGE_LABEL } from '@/lib/constants';
import { SaklarPeta } from './SaklarPeta';
import { SimpanTombol } from './SimpanTombol';

export type ListingCardData = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string;
  address: string;
  featuredImageUrl: string | null;
  rating: number;
  priceRange: string | null;
  isFeatured: boolean;
  category: { name: string; slug: string } | null;
  city: { name: string; slug: string } | null;
  /** [latitude, longitude] when known. */
  coords?: [number, number] | null;
};

/**
 * `ringkas` is the tighter version beside the directory's map: two cards fit
 * side by side on a phone, and "Peta" moves that big map instead of the card.
 */
export function ListingCard({
  listing,
  priority = false,
  ringkas = false,
  aktif = false,
  onPeta,
}: {
  listing: ListingCardData;
  priority?: boolean;
  ringkas?: boolean;
  /** Marks the card whose location is on the map. */
  aktif?: boolean;
  onPeta?: () => void;
}) {
  const excerpt = ringkas ? null : listing.shortDescription || listing.description;
  const place = [listing.category?.name, listing.city?.name].filter(Boolean).join(', ');
  const price = listing.priceRange
    ? (PRICE_RANGE_LABEL[listing.priceRange] ?? listing.priceRange)
    : null;
  const ratio = ringkas ? 'aspect-[3/2]' : 'aspect-[4/3]';

  return (
    <article className="relative min-w-0">
      <Link prefetch={false} href={`/tempat-makan/${listing.slug}`} className="group block">
        <div className={`relative overflow-hidden bg-chip ${ratio}`}>
          {listing.featuredImageUrl ? (
            <Image
              src={listing.featuredImageUrl}
              alt={listing.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover"
              priority={priority}
              loading={priority ? undefined : 'lazy'}
            />
          ) : (
            <span
              aria-hidden="true"
              className={`absolute inset-0 flex items-end font-judul font-semibold leading-none text-redup ${
                ringkas ? 'p-3 text-[22px] sm:p-4 sm:text-[28px]' : 'p-4 text-[32px]'
              } !pb-16`}
            >
              <span className={ringkas ? 'line-clamp-2' : 'line-clamp-4'}>{listing.name}</span>
            </span>
          )}
          {listing.isFeatured && (
            <span className="absolute left-3 top-3 bg-white px-2.5 py-1.5 text-[13px] font-medium leading-[18px]">
              Pilihan Editor
            </span>
          )}
          {aktif && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 bg-aksen" />}
        </div>
        <div className={`flex items-baseline justify-between gap-2.5 ${ringkas ? 'mt-3' : 'mt-3.5'}`}>
          <h3
            className={`line-clamp-2 min-w-0 break-words font-judul font-semibold leading-tight tracking-[-0.008em] transition-colors group-hover:text-aksen ${
              ringkas ? 'text-[21px] sm:text-[25px]' : 'text-[26px]'
            }`}
          >
            {listing.name}
          </h3>
          {listing.rating > 0 && (
            <span className="flex-none text-[15px] font-medium">
              <span aria-hidden="true" className="text-aksen">
                ★
              </span>{' '}
              <span className="sr-only">Rating </span>
              {listing.rating.toFixed(1).replace('.', ',')}
            </span>
          )}
        </div>
        {excerpt && (
          <p
            className="mt-0.5 line-clamp-2 text-[15px] text-redup"
          >
            {excerpt}
          </p>
        )}
        {(place || price) && (
          <p
            className={`flex flex-wrap justify-between gap-x-3 text-[15px] ${
              ringkas ? 'mt-1 sm:mt-1.5' : 'mt-2'
            }`}
          >
            <span>{place}</span>
            {price && <span>{price}</span>}
          </p>
        )}
      </Link>
      {/* Outside the link: a button may not sit inside an <a>. */}
      <div className={`pointer-events-none absolute inset-x-0 top-0 ${ratio}`}>
        {onPeta ? (
          <button
            type="button"
            onClick={onPeta}
            aria-label={`Lihat ${listing.name} di peta`}
            className="pointer-events-auto absolute bottom-2.5 right-2.5 h-11 bg-white px-3.5 text-sm font-medium transition-colors hover:text-aksen"
          >
            Peta
          </button>
        ) : (
          <>
            <SaklarPeta nama={listing.name} alamat={listing.address} coords={listing.coords ?? null} />
            <SimpanTombol slug={listing.slug} nama={listing.name} />
          </>
        )}
      </div>
    </article>
  );
}
