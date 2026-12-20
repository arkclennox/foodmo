import { siteUrl } from '@/lib/seo';
import { listCityCategoryPairs } from '@/lib/queries';
import { THIN_CONTENT_THRESHOLDS } from '@/lib/constants';
import { urlsetXml, xmlResponse } from '@/lib/sitemap-xml';

export const dynamic = 'force-static';
export const revalidate = 86400; // 1 hari

export async function GET() {
  const origin = siteUrl().replace(/\/$/, '');
  const pairs = await listCityCategoryPairs(THIN_CONTENT_THRESHOLDS.cityCategoryMinListings);
  const now = new Date();
  const entries = pairs.map((p) => ({
    loc: `${origin}/kota/${p.citySlug}/${p.categorySlug}`,
    lastmod: now,
    changefreq: 'weekly' as const,
    priority: p.count >= 10 ? 0.8 : 0.7,
  }));
  return xmlResponse(urlsetXml(entries));
}
