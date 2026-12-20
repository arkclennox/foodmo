import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DEFAULT_PAGE_SIZE } from '@/lib/constants';
import { categoryMetadata, CategoryPageView } from '../../category-view';

export const revalidate = 3600;
export const dynamicParams = false;

type Params = { slug: string; page: string };

// Page 2..N of the unfiltered list as real URLs (/kategori/<slug>/halaman/2), so
// crawlers can reach every listing. Page 1 is /kategori/<slug> itself.
export async function generateStaticParams(): Promise<Params[]> {
  if (process.env.SKIP_PUBLIC_SSG === '1') return [];
  const rows = await prisma.category.findMany({
    select: {
      slug: true,
      _count: { select: { listings: { where: { status: 'published' } } } },
    },
  });
  return rows.flatMap((r) => {
    const pages = Math.ceil(r._count.listings / DEFAULT_PAGE_SIZE);
    return Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ({
      slug: r.slug,
      page: String(i + 2),
    }));
  });
}

function pageNumber(raw: string): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 2) notFound();
  return n;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug, page } = await params;
  return categoryMetadata(slug, pageNumber(page));
}

export default async function CategoryPageN({ params }: { params: Promise<Params> }) {
  const { slug, page } = await params;
  return <CategoryPageView slug={slug} page={pageNumber(page)} />;
}
