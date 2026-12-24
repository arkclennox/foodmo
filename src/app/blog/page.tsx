import type { Metadata } from 'next';
import { Breadcrumb } from '@/components/Breadcrumb';
import { BlogView } from '@/components/BlogView';
import { buildMetadata } from '@/lib/seo';
import { prisma } from '@/lib/db';

export const revalidate = 600;

export const metadata: Metadata = buildMetadata({
  title: 'Blog Kuliner',
  description:
    'Artikel dan berita kuliner terbaru — tips, rekomendasi, dan rangkuman tempat makan pilihan.',
  path: '/blog',
});

export default async function BlogIndexPage() {
  const articles = await prisma.article.findMany({
      where: { status: 'published' },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        featuredImageUrl: true,
        publishedAt: true,
        category: { select: { name: true, slug: true } },
      },
  });
  // Only the categories that have articles, most used first.
  const jumlah = new Map<string, { slug: string; name: string; n: number }>();
  for (const { category: c } of articles) {
    if (c) jumlah.set(c.slug, { ...c, n: (jumlah.get(c.slug)?.n ?? 0) + 1 });
  }
  const categories = [...jumlah.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));

  return (
    <div className="wadah pt-5">
      <Breadcrumb items={[{ label: 'Beranda', href: '/' }, { label: 'Blog' }]} />
      <h1 className="judul-1 pb-6 pt-3">Bacaan sebelum makan</h1>
      <BlogView
        articles={articles.map((a) => ({ ...a, publishedAt: a.publishedAt?.toISOString() ?? null }))}
        categories={categories.map(({ slug, name }) => ({ slug, name }))}
        pageSize={9}
      />
    </div>
  );
}
