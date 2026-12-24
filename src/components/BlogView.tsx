'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArticleCard, formatDate, type ArticleCardData } from './ArticleCard';
import { Pagination } from './Pagination';

type Option = { slug: string; name: string };
type Props = { articles: ArticleCardData[]; categories: Option[]; pageSize: number };

function ArtikelUtama({ article }: { article: ArticleCardData }) {
  return (
    <article className="mb-[72px]">
      <Link
        prefetch={false}
        href={`/blog/${article.slug}`}
        className="group grid items-center gap-x-14 gap-y-6 lg:grid-cols-[1.7fr,1fr]"
      >
        <div className="relative aspect-[3/2] overflow-hidden bg-chip">
          {article.featuredImageUrl && (
            <Image
              src={article.featuredImageUrl}
              alt={article.title}
              fill
              sizes="(max-width: 1024px) 100vw, 800px"
              className="object-cover"
              priority
            />
          )}
        </div>
        <div className="min-w-0">
          <p className="flex flex-wrap gap-x-2 text-[15px] text-redup">
            {article.category && <span className="font-medium text-aksen">{article.category.name}</span>}
            {formatDate(article.publishedAt)}
          </p>
          <h2 className="judul-2 mt-2.5 break-words !text-[clamp(34px,3.6vw,52px)] transition-colors group-hover:text-aksen">
            {article.title}
          </h2>
          {article.excerpt && <p className="mt-4 text-lg text-redup">{article.excerpt}</p>}
        </div>
      </Link>
    </article>
  );
}

function BlogLayout({
  articles,
  categories,
  pageSize,
  search,
  category,
  page,
}: Props & { search: string; category: string; page: number }) {
  const q = search.trim().toLocaleLowerCase('id-ID');
  const filtered = articles.filter((a) => {
    if (category && a.category?.slug !== category) return false;
    if (q && !`${a.title}\n${a.excerpt ?? ''}`.toLocaleLowerCase('id-ID').includes(q)) return false;
    return true;
  });
  // The first page opens with one large article on top of a normal page of cards.
  const [utama, ...lainnya] = filtered;
  const totalPages = Math.max(1, Math.ceil(lainnya.length / pageSize));
  const items = lainnya.slice((page - 1) * pageSize, page * pageSize);
  const href = (ubah: { category?: string; page?: number }) => {
    const qs = new URLSearchParams();
    const kategori = ubah.category ?? category;
    if (search) qs.set('search', search);
    if (kategori) qs.set('category', kategori);
    if (ubah.page && ubah.page > 1) qs.set('page', String(ubah.page));
    const s = qs.toString();
    return s ? `/blog?${s}` : '/blog';
  };

  return (
    <>
      <div className="mb-8 flex flex-col-reverse justify-between gap-x-12 gap-y-4 border-b border-garis lg:flex-row lg:items-end">
        <div
          role="group"
          aria-label="Kategori artikel"
          className="-mx-5 flex min-w-0 gap-x-[26px] overflow-x-auto px-5 [scrollbar-width:none]"
        >
          {[{ slug: '', name: 'Semua' }, ...categories].map((c) => (
            <Link
              prefetch={false}
              scroll={false}
              key={c.slug}
              href={href({ category: c.slug })}
              aria-current={c.slug === category ? 'true' : undefined}
              className={`flex h-[46px] flex-none items-center whitespace-nowrap border-b-2 font-medium transition-colors focus-visible:!-outline-offset-[3px] ${
                c.slug === category ? 'border-aksen' : 'border-transparent text-redup hover:text-navy'
              }`}
            >
              {c.name}
            </Link>
          ))}
        </div>
        <form
          key={`${search}|${category}`}
          action="/blog"
          method="get"
          role="search"
          className="flex items-center border-b-2 border-navy lg:-mb-px lg:w-[260px] lg:flex-none"
        >
          {category && <input type="hidden" name="category" value={category} />}
          <input
            type="search"
            name="search"
            aria-label="Cari artikel"
            defaultValue={search}
            placeholder="Cari artikel"
            className="h-11 min-w-0 flex-1 border-0 bg-transparent p-0 text-base placeholder:text-redup"
          />
          <button type="submit" className="h-11 px-2 text-[15px] font-medium transition-colors hover:text-aksen">
            Cari
          </button>
        </form>
      </div>

      {!utama || (page > 1 && items.length === 0) ? (
        <div className="flex flex-col items-center gap-3.5 bg-lembut px-6 py-20 text-center">
          <h2 className="judul-2">Belum ada yang cocok</h2>
          <p className="max-w-[440px] text-redup">Coba kata lain, atau lihat semua artikelnya.</p>
          <Link prefetch={false} href="/blog" className="tombol-utama">
            Semua artikel
          </Link>
        </div>
      ) : (
        <>
          {page === 1 && <ArtikelUtama article={utama} />}
          <div className="grid gap-x-5 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
          <Pagination page={page} totalPages={totalPages} buildHref={(p) => href({ page: p })} />
        </>
      )}
    </>
  );
}

function BlogFromUrl(props: Props) {
  const sp = useSearchParams();
  const raw = Number(sp.get('page'));
  const page = Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
  return (
    <BlogLayout
      {...props}
      search={sp.get('search') ?? ''}
      category={sp.get('category') ?? ''}
      page={page}
    />
  );
}

/** Blog list for the static site: all published cards are in the page; filtering runs in the browser. */
export function BlogView(props: Props) {
  return (
    <Suspense fallback={<BlogLayout {...props} search="" category="" page={1} />}>
      <BlogFromUrl {...props} />
    </Suspense>
  );
}
