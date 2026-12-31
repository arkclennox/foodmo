import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Breadcrumb } from '@/components/Breadcrumb';
import { ArticleCard, formatDate } from '@/components/ArticleCard';
import { toCardData } from '@/lib/listing-index';
import { ListingCard } from '@/components/ListingCard';
import { TULISAN } from '@/components/Tulisan';
import { daftarIsi } from '@/lib/daftar-isi';
import { buildMetadata, siteUrl } from '@/lib/seo';
import { breadcrumbSchema, jsonLdScript } from '@/lib/schema';
import { sisipkanPeta, slugTempat } from '@/lib/peta-artikel';
import { findArticleBySlug, listArticles, listTempatPeta } from '@/lib/queries';
import { prisma } from '@/lib/db';
import { AdsterraBanner } from '@/components/AdsterraBanner';
import { AdsterraNative } from '@/components/AdsterraNative';


export const revalidate = 604800; // 7 hari; edit dari admin/API langsung di-revalidate on-demand
// Static export: every published page is generated at build time; anything
// else (drafts, archived, deleted) is a 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  if (process.env.SKIP_PUBLIC_SSG === '1') return [];
  const items = await prisma.article.findMany({
    where: { status: 'published' },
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
  const article = await findArticleBySlug(slug);
  if (!article) return buildMetadata({ title: 'Artikel tidak ditemukan' });
  return buildMetadata({
    // Some imported meta titles end in "| Foodmo"; the layout template adds the brand.
    title: (article.metaTitle || article.title).replace(/\s*[|·–—-]\s*foodmo\s*$/i, ''),
    description:
      article.metaDescription ||
      article.excerpt ||
      article.contentHtml.replace(/<[^>]+>/g, '').slice(0, 160),
    path: `/blog/${article.slug}`,
    image: article.featuredImageUrl || undefined,
    type: 'article',
  });
}

function toIsoString(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await findArticleBySlug(slug);
  if (!article) notFound();

  const [related, latest, tempat] = await Promise.all([
    listArticles({ categorySlug: article.category?.slug, limit: 4 }),
    listArticles({ limit: 4 }),
    listTempatPeta(slugTempat(article.contentHtml)),
  ]);
  // Same category first, then the newest ones until there are three.
  const relatedItems = [...related.items, ...latest.items]
    .filter((a, i, all) => a.id !== article.id && all.findIndex((b) => b.id === a.id) === i)
    .slice(0, 3);
  const { html, isi } = daftarIsi(article.contentHtml);
  const denganPeta = sisipkanPeta(article.slug, html, tempat);

  const isOrgAuthor =
    !article.authorName || /^(tim\s+)?foodmo$/i.test(article.authorName.trim());
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.excerpt || undefined,
    image: article.featuredImageUrl || siteUrl('/og-image.png'),
    datePublished: toIsoString(article.publishedAt ?? article.createdAt),
    dateModified: toIsoString(article.updatedAt),
    author: isOrgAuthor
      ? { '@type': 'Organization', name: article.authorName || 'FoodMo', url: siteUrl() }
      : { '@type': 'Person', name: article.authorName },
    publisher: {
      '@type': 'Organization',
      name: 'FoodMo',
      url: siteUrl(),
    },
    mainEntityOfPage: siteUrl(`/blog/${article.slug}`),
  };
  const breadcrumbs = breadcrumbSchema([
    { name: 'Beranda', url: '/' },
    { name: 'Blog', url: '/blog' },
    { name: article.title },
  ]);

  return (
    <>
      <article>
        <header className="wadah pt-5">
          <Breadcrumb
            items={[
              { label: 'Beranda', href: '/' },
              { label: 'Blog', href: '/blog' },
              { label: article.category?.name ?? article.title },
            ]}
          />
          <h1 className="judul-1 max-w-[1080px] break-words pt-3 !text-[clamp(42px,5.6vw,80px)]">{article.title}</h1>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
            {article.excerpt && (
              <p className="max-w-[640px] text-xl leading-normal text-redup">{article.excerpt}</p>
            )}
            <p className="text-[15px]">
              {[article.authorName, formatDate(article.publishedAt)].filter(Boolean).join(', ')}
            </p>
          </div>
          {article.featuredImageUrl && (
            <div className="relative mt-9 aspect-[3/2] w-full overflow-hidden bg-chip md:aspect-[16/8]">
              <Image
                src={article.featuredImageUrl}
                alt={article.title}
                fill
                sizes="(max-width: 1312px) 100vw, 1312px"
                className="object-cover"
                priority
              />
            </div>
          )}
        </header>

        <div className="wadah grid items-start gap-x-[72px] gap-y-8 pt-[clamp(40px,5vw,72px)] lg:grid-cols-[minmax(0,1fr),minmax(0,2.4fr)]">
          {isi.length > 1 ? (
            <nav aria-label="Isi artikel" className="min-w-0 lg:sticky lg:top-8">
              <h2 className="mb-2 !font-sans text-[15px] font-medium">Isi artikel</h2>
              <ol className="text-[15px] leading-normal">
                {isi.map((b) => (
                  <li key={b.id} className="border-t border-garis">
                    <a href={`#${b.id}`} className="block py-[11px] text-redup transition-colors hover:text-aksen">
                      {b.teks}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : (
            <div className="hidden lg:block" />
          )}
          <div className="min-w-0 max-w-[680px]">
            <div
              className={`${TULISAN} text-lg leading-[1.7] prose-h2:text-[clamp(32px,3.07vw,43px)] md:text-[19px]`}
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: denganPeta }}
            />
            <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-garis pt-5 text-[15px]">
              <p className="flex flex-wrap gap-x-3 text-redup">
                {article.tags.map((t) => (
                  <span key={t}>#{t.replace(/\s+/g, '')}</span>
                ))}
              </p>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${article.title}\n${siteUrl(`/blog/${article.slug}`)}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="tombol-tautan !text-[15px]"
              >
                Kirim ke WhatsApp
              </a>
            </div>
            <AdsterraBanner className="mt-10" />
          </div>
        </div>
      </article>

      {article.relatedListings.length > 0 && (
        <section className="wadah pt-bagian">
          <h2 className="judul-2 mb-7">Tempat yang dibahas</h2>
          <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {article.relatedListings.map(toCardData).map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </section>
      )}

      <AdsterraNative className="mt-12" />

      {relatedItems.length > 0 && (
        <section className="wadah pt-bagian">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <h2 className="judul-2">Lanjut baca</h2>
            <Link prefetch={false} href="/blog" className="tombol-tautan">
              Semua artikel
            </Link>
          </div>
          <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {relatedItems.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}

      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdScript(structuredData) }}
      />
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbs) }}
      />
    </>
  );
}
