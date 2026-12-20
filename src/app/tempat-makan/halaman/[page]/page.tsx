import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { DEFAULT_PAGE_SIZE } from '@/lib/constants';
import { DirectoryPageView, directoryMetadata } from '../../directory-view';

export const revalidate = 600;
export const dynamicParams = false;

type Params = { page: string };

// Page 2..N of the unfiltered directory as real URLs (/tempat-makan/halaman/2).
export async function generateStaticParams(): Promise<Params[]> {
  if (process.env.SKIP_PUBLIC_SSG === '1') return [];
  const total = await prisma.listing.count({ where: { status: 'published' } });
  const pages = Math.ceil(total / DEFAULT_PAGE_SIZE);
  return Array.from({ length: Math.max(0, pages - 1) }, (_, i) => ({ page: String(i + 2) }));
}

function pageNumber(raw: string): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 2) notFound();
  return n;
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { page } = await params;
  return directoryMetadata(pageNumber(page));
}

export default async function DirectoryPageN({ params }: { params: Promise<Params> }) {
  const { page } = await params;
  return <DirectoryPageView page={pageNumber(page)} />;
}
