import { Breadcrumb } from './Breadcrumb';

/** Long text in the site's own type: articles and the policy pages. */
export const TULISAN = [
  'prose prose-navy max-w-[680px] break-words text-navy',
  'prose-headings:font-judul prose-headings:font-semibold prose-headings:tracking-[-0.008em] prose-headings:text-navy',
  'prose-h2:mb-3 prose-h2:mt-12 prose-h2:scroll-mt-5 prose-h2:leading-[1.2] first:prose-h2:mt-0',
  'prose-h3:mb-2 prose-h3:mt-8 prose-h3:text-[26px] prose-h3:leading-tight',
  'prose-a:font-medium prose-a:underline-offset-4 hover:prose-a:text-aksen',
  'prose-strong:font-semibold prose-strong:text-navy prose-li:marker:text-redup',
].join(' ');

/** Shared frame for the pages without their own design: about, legal and policies. */
export function HalamanTeks({
  crumb,
  title,
  updated,
  children,
}: {
  crumb: string;
  title: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="wadah pt-5">
      <Breadcrumb items={[{ label: 'Beranda', href: '/' }, { label: crumb }]} />
      <header className="pb-10 pt-3 lg:pb-14">
        <h1 className="judul-1 max-w-[1000px] break-words !text-[clamp(46px,5.6vw,80px)]">{title}</h1>
        {updated && <p className="mt-4 text-redup">Terakhir diperbarui: {updated}</p>}
      </header>
      <div className="lg:pl-[25%]">
        <div className={`${TULISAN} text-[17px] leading-[1.7] prose-h2:text-[clamp(28px,2.6vw,36px)]`}>{children}</div>
      </div>
    </div>
  );
}
