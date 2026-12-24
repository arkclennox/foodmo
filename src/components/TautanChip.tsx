import Link from 'next/link';

export function TautanChip({ items }: { items: Array<{ href: string; label: string; count?: number }> }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((i) => (
        <Link
          prefetch={false}
          key={i.href}
          href={i.href}
          className="flex min-h-[44px] items-center gap-2 bg-chip px-4 py-2 text-[15px] font-medium transition-colors hover:bg-garis"
        >
          {i.label}
          {i.count !== undefined && <span className="text-redup">{i.count.toLocaleString('id-ID')}</span>}
        </Link>
      ))}
    </div>
  );
}
