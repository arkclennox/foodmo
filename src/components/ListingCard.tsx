import Link from 'next/link';
import Image from 'next/image';
import { PRICE_RANGE_LABEL } from '@/lib/constants';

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
};

export function ListingCard({
  listing,
  priority = false,
}: {
  listing: ListingCardData;
  priority?: boolean;
}) {
  const excerpt = listing.shortDescription || listing.description;
  const place = [listing.category?.name, listing.city?.name].filter(Boolean).join(', ');
  const price = listing.priceRange
    ? (PRICE_RANGE_LABEL[listing.priceRange] ?? listing.priceRange)
    : null;

  return (
    <article>
      <Link prefetch={false} href={`/tempat-makan/${listing.slug}`} className="group block">
        <div className="relative aspect-[4/3] overflow-hidden bg-chip">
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
              className="absolute inset-0 flex items-end p-4 font-judul text-[32px] font-semibold leading-none text-redup"
            >
              <span className="line-clamp-4">{listing.name}</span>
            </span>
          )}
          {listing.isFeatured && (
            <span className="absolute left-3 top-3 bg-white px-2.5 py-1.5 text-[13px] font-medium leading-[18px]">
              Pilihan Editor
            </span>
          )}
        </div>
        <div className="mt-3.5 flex items-baseline justify-between gap-3">
          <h3 className="line-clamp-2 font-judul text-[26px] font-semibold leading-tight tracking-[-0.008em] transition-colors group-hover:text-aksen">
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
        {excerpt && <p className="mt-0.5 line-clamp-2 text-[15px] text-redup">{excerpt}</p>}
        {(place || price) && (
          <p className="mt-2 flex flex-wrap justify-between gap-x-3 text-[15px]">
            <span>{place}</span>
            {price && <span>{price}</span>}
          </p>
        )}
      </Link>
    </article>
  );
}
