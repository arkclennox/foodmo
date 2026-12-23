import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { cityMetadata, CityPageView } from './city-view';

export const revalidate = 3600;
export const dynamicParams = false;

export async function generateStaticParams() {
  if (process.env.SKIP_PUBLIC_SSG === '1') return [];
  const items = await prisma.city.findMany({
    where: { listings: { some: { status: 'published' } } },
    select: { slug: true },
  });
  return items.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return cityMetadata(slug);
}

export default async function CityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CityPageView slug={slug} />;
}
