'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { DirectoryLayout, type DirectoryOptions } from './DirectoryLayout';
import type { ListingCardData } from './ListingCard';
import { DEFAULT_SORT, queryIndex, type DirectoryState, type ListingIndex } from '@/lib/listing-index';
import { loadListingIndex } from '@/lib/load-listing-index';
import { currentCategorySlug } from '../../cloudflare/api-worker/src/categories.js';

/**
 * Directory search/filter/sort/pagination for the static site. The default
 * view (no query string) is the server-rendered first page passed in as
 * `initial`; anything else is computed in the browser from the listing index.
 */
export function DirectoryView({
  options,
  initial,
  pageSize,
  initialPage = 1,
}: {
  options: DirectoryOptions;
  initial: { items: ListingCardData[]; total: number; totalPages: number };
  pageSize: number;
  initialPage?: number;
}) {
  const sp = useSearchParams();
  const state: DirectoryState = {
    search: sp.get('search') ?? '',
    category: options.fixed?.category ?? currentCategorySlug(sp.get('category') ?? ''),
    city: options.fixed?.city ?? sp.get('city') ?? '',
    price: sp.get('price') ?? '',
    facility: sp.get('facility') ?? '',
    sort: sp.get('sort') || DEFAULT_SORT,
  };
  // On /<base>/halaman/<n> the path sets the page; a query string (filters or
  // ?page=) starts from its own page 1.
  const rawPage = Number(sp.get('page'));
  const page =
    Number.isFinite(rawPage) && rawPage >= 1
      ? Math.floor(rawPage)
      : sp.toString()
        ? 1
        : initialPage;
  const isDefault =
    page === initialPage &&
    state.sort === DEFAULT_SORT &&
    !state.search &&
    !state.price &&
    !state.facility &&
    (options.fixed?.category ? true : !state.category) &&
    (options.fixed?.city ? true : !state.city);

  const [index, setIndex] = useState<ListingIndex | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (isDefault || index) return;
    let alive = true;
    loadListingIndex()
      .then((d) => alive && setIndex(d))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [isDefault, index]);

  const key = JSON.stringify([state, page]);
  const result = useMemo(
    () => (isDefault || !index ? null : queryIndex(index, state, page, pageSize)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index, key, isDefault, pageSize],
  );

  if (isDefault) {
    return <DirectoryLayout options={options} state={state} page={initialPage} {...initial} />;
  }
  return (
    <DirectoryLayout
      options={options}
      state={state}
      page={page}
      items={result?.items ?? []}
      total={result?.total ?? 0}
      totalPages={result?.totalPages ?? 1}
      loading={!result}
      failed={failed}
    />
  );
}
