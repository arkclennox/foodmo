import Link from 'next/link';
import Image from 'next/image';

export type ArticleCardData = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  featuredImageUrl: string | null;
  publishedAt: Date | string | null;
  category: { name: string; slug: string } | null;
};

export function formatDate(value: Date | string | null): string {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function ArticleCard({ article }: { article: ArticleCardData }) {
  return (
    <article>
      <Link prefetch={false} href={`/blog/${article.slug}`} className="group block">
        <div className="relative aspect-[3/2] overflow-hidden bg-chip">
          {article.featuredImageUrl && (
            <Image
              src={article.featuredImageUrl}
              alt={article.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover"
              loading="lazy"
            />
          )}
        </div>
        <p className="mt-3.5 flex flex-wrap gap-x-2 text-sm text-redup">
          {article.category && (
            <span className="font-medium text-aksen">{article.category.name}</span>
          )}
          {formatDate(article.publishedAt)}
        </p>
        <h3 className="judul-3 mt-1 transition-colors group-hover:text-aksen">{article.title}</h3>
        {article.excerpt && (
          <p className="mt-1.5 line-clamp-3 text-[15px] text-redup">{article.excerpt}</p>
        )}
      </Link>
    </article>
  );
}
