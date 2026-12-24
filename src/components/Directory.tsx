import { Suspense } from 'react';
import { DirectoryLayout, type DirectoryOptions } from './DirectoryLayout';
import { DirectoryView } from './DirectoryView';
import type { ListingCardData } from './ListingCard';
import { DEFAULT_SORT, type DirectoryState } from '@/lib/listing-index';

/**
 * Server wrapper: the static HTML contains one page of the unfiltered list
 * (Suspense fallback),
 * then DirectoryView takes over in the browser and applies the query string.
 */
export function Directory({
  options,
  initial,
  pageSize,
  initialPage = 1,
}: {
  options: DirectoryOptions;
  initial: { items: ListingCardData[]; total: number; totalPages: number };
  pageSize: number;
  /** Page number of `initial` (2+ on /<base>/halaman/<n>). */
  initialPage?: number;
}) {
  const defaultState: DirectoryState = {
    search: '',
    category: options.fixed?.category ?? '',
    city: options.fixed?.city ?? '',
    price: '',
    facility: '',
    sort: DEFAULT_SORT,
  };
  return (
    <Suspense
      fallback={<DirectoryLayout options={options} state={defaultState} page={initialPage} {...initial} />}
    >
      <DirectoryView options={options} initial={initial} pageSize={pageSize} initialPage={initialPage} />
    </Suspense>
  );
}
