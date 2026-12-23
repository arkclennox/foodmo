import type { Metadata } from 'next';
import { listCityCategoryPairs } from '@/lib/queries';
import { THIN_CONTENT_THRESHOLDS } from '@/lib/constants';
import { cityCategoryMetadata, CityCategoryPageView } from '../city-category-view';

export const revalidate = 3600;
export const dynamicParams = false;

type Params = { slug: string; category: string };

export async function generateStaticParams(): Promise<Params[]> {
  if (process.env.SKIP_PUBLIC_SSG === '1') return [];
  const pairs = await listCityCategoryPairs(THIN_CONTENT_THRESHOLDS.cityCategoryMinListings);
  return pairs.map((p) => ({ slug: p.citySlug, category: p.categorySlug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug, category } = await params;
  return cityCategoryMetadata(slug, category);
}

export default async function CityCategoryPage({ params }: { params: Promise<Params> }) {
  const { slug, category } = await params;
  return <CityCategoryPageView slug={slug} categorySlug={category} />;
}
