import Link from 'next/link';
import { ReviewActions } from '@/components/admin/ReviewActions';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

const TAB = [
  ['pending', 'Menunggu'],
  ['approved', 'Tayang'],
  ['rejected', 'Ditolak'],
] as const;

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const diminta = (await searchParams).status;
  const status = TAB.find(([s]) => s === diminta)?.[0] ?? 'pending';
  const [jumlah, reviews] = await Promise.all([
    prisma.review.groupBy({ by: ['status'], _count: true }),
    prisma.review.findMany({
      where: { status },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { listing: { select: { name: true, slug: true } } },
    }),
  ]);
  return (
    <div>
      <h1 className="mb-4 text-xl font-semibold text-black">Ulasan pengunjung</h1>
      <div className="mb-4 flex flex-wrap gap-2">
        {TAB.map(([s, label]) => (
          <Link
            key={s}
            href={`/admin/reviews?status=${s}`}
            aria-current={s === status ? 'page' : undefined}
            className={s === status ? 'btn-primary' : 'btn-ghost'}
          >
            {label} ({jumlah.find((j) => j.status === s)?._count ?? 0})
          </Link>
        ))}
      </div>
      {reviews.length === 0 && (
        <p className="rounded-xl border border-border bg-white p-6 text-sm text-black/60">Tidak ada ulasan di sini.</p>
      )}
      <ul className="flex flex-col gap-3">
        {reviews.map((r) => (
          <li key={r.id} className="rounded-xl border border-border bg-white p-5 text-sm">
            <p className="font-semibold text-black">
              {r.name}, {r.rating} dari 5 bintang
            </p>
            <p className="text-black/60">
              <Link href={`/tempat-makan/${r.listing.slug}`} className="underline">
                {r.listing.name}
              </Link>
              , {r.createdAt.toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' })}
            </p>
            <p className="my-3 whitespace-pre-line break-words text-black">{r.text}</p>
            <ReviewActions id={r.id} status={r.status} />
          </li>
        ))}
      </ul>
    </div>
  );
}
