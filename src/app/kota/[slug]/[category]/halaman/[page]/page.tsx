import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { listCityCategoryPairs } from '@/lib/queries';
import { DEFAULT_PAGE_SIZE, THIN_CONTENT_THRESHOLDS } from '@/lib/constants';
import { cityCategoryMetadata, CityCategoryPageView } from '../../../city-category-view';

export const revalidate = 3600;
export const dynamicParams = false;

type Params = { slug: string; category: string; page: string };

// Page 2..N of /kota/<slug>/<category> as real URLs, so the pagination links
// resolve and crawlers can reach every listing.
export async function generateStaticParams(): Promise<Params[]> {
  if (process.env.SKIP_PUBLIC_SSG === '1') return [];
  const pairs = await listCityCategoryPairs(THIN_CONTENT_THRESHOLDS.cityCategoryMinListings);
  return pairs.flatMap((p) => {
    const pages = Math.ceil(p.count / DEFAULT_PAGE_SIZE);
    return Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ({
      slug: p.citySlug,
      category: p.categorySlug,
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
  const { slug, category, page } = await params;
  return cityCategoryMetadata(slug, category, pageNumber(page));
}

export default async function CityCategoryPageN({ params }: { params: Promise<Params> }) {
  const { slug, category, page } = await params;
  return <CityCategoryPageView slug={slug} categorySlug={category} page={pageNumber(page)} />;
}
