import type { Metadata } from 'next';
import { prisma } from '@/lib/db';
import { categoryMetadata, CategoryPageView } from './category-view';

export const revalidate = 3600;
export const dynamicParams = false;

export async function generateStaticParams() {
  if (process.env.SKIP_PUBLIC_SSG === '1') return [];
  const items = await prisma.category.findMany({
    where: {
      type: 'listing',
      listings: { some: { status: 'published' } },
    },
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
  return categoryMetadata(slug);
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <CategoryPageView slug={slug} />;
}
