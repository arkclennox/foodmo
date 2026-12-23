import { siteUrl } from '@/lib/seo';
import { prisma } from '@/lib/db';
import { THIN_CONTENT_THRESHOLDS } from '@/lib/constants';
import { urlsetXml, xmlResponse } from '@/lib/sitemap-xml';

export const dynamic = 'force-static';
export const revalidate = 86400; // 1 hari

export async function GET() {
  const origin = siteUrl().replace(/\/$/, '');
  const categories = await prisma.category.findMany({
    where: { type: 'listing', listings: { some: { status: 'published' } } },
    include: {
      _count: { select: { listings: { where: { status: 'published' } } } },
    },
  });
  // The row's own updatedAt never moves when its listings change.
  const latest = await prisma.listing.groupBy({
    by: ['categoryId'],
    where: { status: 'published', categoryId: { not: null } },
    _max: { updatedAt: true },
  });
  const lastUpdated = new Map(latest.map((g) => [g.categoryId, g._max.updatedAt]));
  const entries = categories
    .filter((c) => c._count.listings >= THIN_CONTENT_THRESHOLDS.categoryMinListings)
    .map((c) => ({
      loc: `${origin}/kategori/${c.slug}`,
      lastmod: lastUpdated.get(c.id) ?? c.updatedAt,
      changefreq: 'weekly' as const,
      priority: 0.7,
    }));
  return xmlResponse(urlsetXml(entries));
}
