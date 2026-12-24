import type { ListingIndex } from './listing-index';

let indexPromise: Promise<ListingIndex> | null = null;

/** Fetches /data/listings.json once per visit; a failed fetch can be retried. */
export function loadListingIndex(): Promise<ListingIndex> {
  indexPromise ??= fetch('/data/listings.json').then((r) => {
    if (!r.ok) throw new Error(`index ${r.status}`);
    return r.json() as Promise<ListingIndex>;
  });
  indexPromise.catch(() => {
    indexPromise = null; // allow a retry on the next navigation
  });
  return indexPromise;
}
