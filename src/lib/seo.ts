import type { Metadata } from 'next';

export const SITE_NAME = 'FoodMo';

export const SITE_DESCRIPTION =
  'Temukan restoran, cafe, dan warung makan terbaik di seluruh Indonesia — lengkap dengan alamat, harga, fasilitas, dan artikel kuliner pilihan.';

export function siteUrl(path = ''): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  if (!path) return base;
  return `${base.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Cleans a stored listing title: drops a trailing "| Foodmo" (the layout already
 * appends the brand) and, when the page shows no hours, the "Jam Buka" promise.
 */
export function cleanListingTitle(title: string, hasHours: boolean): string {
  let t = title.replace(/\s*[|·–—-]\s*foodmo\s*$/i, '').trim();
  if (!hasHours) {
    t = t
      .replace(/,\s*Jam Buka\s*(?=&)/gi, ' ')
      .replace(/,\s*([^,&:]+?)\s*&\s*Jam Buka\b/gi, ' & $1')
      .replace(/\s*&\s*Jam Buka\b/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
  return t;
}

export function buildMetadata(input: {
  title: string;
  description?: string;
  path?: string;
  image?: string;
  type?: 'website' | 'article';
  noindex?: boolean;
}): Metadata {
  const description = input.description ?? SITE_DESCRIPTION;
  const url = siteUrl(input.path ?? '/');
  const image = input.image || siteUrl('/og-image.png');
  return {
    title: input.title,
    description,
    alternates: { canonical: url },
    robots: input.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      title: input.title,
      description,
      url,
      siteName: SITE_NAME,
      type: input.type ?? 'website',
      images: [{ url: image }],
    },
    twitter: {
      card: 'summary_large_image',
      title: input.title,
      description,
      images: [image],
    },
  };
}
