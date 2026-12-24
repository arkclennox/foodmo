import Link from 'next/link';

export function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  const windowSize = 2;
  const pages: Array<number | '…'> = [];
  const start = Math.max(1, page - windowSize);
  const end = Math.min(totalPages, page + windowSize);
  if (start > 1) {
    pages.push(1);
    if (start > 2) pages.push('…');
  }
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages) {
    if (end < totalPages - 1) pages.push('…');
    pages.push(totalPages);
  }

  const step = 'tombol-tautan !text-[15px]';
  return (
    <nav
      className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-garis pt-5"
      aria-label="Halaman"
    >
      {page > 1 ? (
        <Link prefetch={false} href={buildHref(page - 1)} rel="prev" className={step}>
          Sebelumnya
        </Link>
      ) : (
        <span className="hidden min-h-[44px] items-center text-[15px] text-redup sm:inline-flex">
          Sebelumnya
        </span>
      )}
      <div className="order-last flex basis-full items-center justify-center gap-1 sm:order-none sm:basis-auto">
        {pages.map((p, idx) =>
          p === '…' ? (
            <span key={`dot-${idx}`} className="w-5 text-center">
              …
            </span>
          ) : (
            <Link
              prefetch={false}
              key={p}
              href={buildHref(p)}
              aria-label={`Halaman ${p}`}
              aria-current={p === page ? 'page' : undefined}
              // Neighbours two steps away do not fit on a phone.
              className={`h-11 min-w-[40px] place-items-center px-1.5 text-[15px] font-medium transition-colors sm:min-w-[44px] ${
                totalPages > 5 && Math.abs(p - page) === 2 && p !== 1 && p !== totalPages ? 'hidden sm:grid' : 'grid'
              } ${p === page ? 'bg-navy text-white' : 'hover:text-aksen'}`}
            >
              {p}
            </Link>
          ),
        )}
      </div>
      {page < totalPages ? (
        <Link prefetch={false} href={buildHref(page + 1)} rel="next" className={`${step} ml-auto sm:ml-0`}>
          Berikutnya
        </Link>
      ) : (
        <span className="hidden min-h-[44px] items-center text-[15px] text-redup sm:inline-flex">
          Berikutnya
        </span>
      )}
    </nav>
  );
}
