import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArticleCard } from '@/components/ArticleCard';
import { Breadcrumb } from '@/components/Breadcrumb';
import { BagikanTombol } from '@/components/BagikanTombol';
import { GaleriTempat } from '@/components/GaleriTempat';
import { ListingCard } from '@/components/ListingCard';
import { SimpanTombol } from '@/components/SimpanTombol';
import { Ulasan } from '@/components/Ulasan';
import { PesanMeja } from '@/components/PesanMeja';
import { PetaTempat, googleMapsHref, ruteHref } from '@/components/PetaTempat';
import { findListingBySlug, listRelatedListings } from '@/lib/queries';
import { PRICE_RANGE_LABEL, THIN_CONTENT_THRESHOLDS } from '@/lib/constants';
import { jamPerHari, parseOpeningHours, summarizeHours } from '@/lib/opening-hours';
import { toCardData } from '@/lib/listing-index';
import { nomorWhatsapp } from '@/lib/whatsapp';
import { buildMetadata, siteUrl, cleanListingTitle } from '@/lib/seo';
import { breadcrumbSchema, jsonLdScript } from '@/lib/schema';
import {
  classifyFacilities,
  FACILITY_SECTION_LABELS,
  FACILITY_SECTION_ORDER,
} from '@/lib/facilities';
import { prisma } from '@/lib/db';
import { AdsterraBanner } from '@/components/AdsterraBanner';
import { AdsterraNative } from '@/components/AdsterraNative';

export const revalidate = 604800; // 7 hari; edit dari admin/API langsung di-revalidate on-demand
// Static export: every published page is generated at build time; anything
// else (drafts, archived, deleted) is a 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  if (process.env.SKIP_PUBLIC_SSG === '1') return [];
  const items = await prisma.listing.findMany({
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
  const listing = await findListingBySlug(slug);
  if (!listing) {
    return buildMetadata({ title: 'Tempat makan tidak ditemukan', noindex: true });
  }
  const thin =
    (listing.description?.trim().length ?? 0) <
    THIN_CONTENT_THRESHOLDS.listingDescriptionChars;
  // "Bakso Ayu Banjarmasin: Alamat & Jam Buka" — what people search for a
  // place; the city is left out when the name already contains it.
  const cityName = listing.city?.name;
  const where =
    cityName && !listing.name.toLowerCase().includes(cityName.toLowerCase()) ? ` ${cityName}` : '';
  const hasHours = parseOpeningHours(listing.openingHours).length > 0;
  // Some listings only state their hours in the description text.
  const showsHours = hasHours || /\b\d{1,2}[.:]\d{2}\b|\b24 jam\b/i.test(listing.description);
  return buildMetadata({
    title: listing.metaTitle
      ? cleanListingTitle(listing.metaTitle, showsHours)
      : `${listing.name}${where}: Alamat${hasHours ? ' & Jam Buka' : ''}`,
    description:
      listing.metaDescription ||
      listing.shortDescription ||
      listing.description.slice(0, 160),
    path: `/tempat-makan/${listing.slug}`,
    image: listing.featuredImageUrl || undefined,
    type: 'website',
    noindex: thin,
  });
}

const JUDUL = 'judul-2 !text-[clamp(32px,2.82vw,39px)] mb-5';
const TAUTAN = 'font-medium underline underline-offset-4 transition-colors hover:text-aksen';

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await findListingBySlug(slug);
  if (!listing) notFound();

  const openingHours = parseOpeningHours(listing.openingHours);
  const [related, relatedArticles, cityCategoryCount] = await Promise.all([
    listRelatedListings({
      categorySlug: listing.category?.slug,
      citySlug: listing.city?.slug,
      limit: 4,
    }),
    prisma.article.findMany({
      where: {
        status: 'published',
        relatedListingIds: { contains: `"${listing.id}"` },
      },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      take: 3,
      include: { category: { select: { name: true, slug: true } } },
    }),
    listing.cityId && listing.categoryId
      ? prisma.listing.count({
          where: {
            status: 'published',
            cityId: listing.cityId,
            categoryId: listing.categoryId,
          },
        })
      : Promise.resolve(0),
  ]);
  const hasCityCategoryHub =
    Boolean(listing.city && listing.category) &&
    cityCategoryCount >= THIN_CONTENT_THRESHOLDS.cityCategoryMinListings;
  const relatedItems = related.items.filter((i) => i.id !== listing.id).slice(0, 3).map(toCardData);

  const breadcrumbs = breadcrumbSchema([
    { name: 'Beranda', url: '/' },
    { name: 'Direktori', url: '/tempat-makan' },
    ...(listing.city ? [{ name: listing.city.name, url: `/kota/${listing.city.slug}` }] : []),
    { name: listing.name },
  ]);
  const sameAs = [listing.websiteUrl, listing.instagramUrl, listing.tiktokUrl].filter(
    (u): u is string => Boolean(u && u.trim()),
  );
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: listing.name,
    description: listing.description,
    image: listing.featuredImageUrl || siteUrl('/og-image.png'),
    address: {
      '@type': 'PostalAddress',
      streetAddress: listing.address,
      addressLocality: listing.city?.name,
      addressCountry: 'ID',
    },
    geo:
      listing.latitude != null && listing.longitude != null
        ? {
            '@type': 'GeoCoordinates',
            latitude: listing.latitude,
            longitude: listing.longitude,
          }
        : undefined,
    hasMap: listing.googleMapsUrl || undefined,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
    telephone: listing.phone || undefined,
    url: siteUrl(`/tempat-makan/${listing.slug}`),
    servesCuisine: listing.category?.name,
    priceRange: listing.priceRange || undefined,
  };

  // The main photo is often stored twice, in /featured/ and /gallery/, under the same file name.
  const fileName = (url: string) => url.slice(url.lastIndexOf('/') + 1);
  const images = [listing.featuredImageUrl, ...listing.galleryImagesList]
    .filter((u): u is string => Boolean(u))
    .filter((u, i, all) => all.findIndex((v) => fileName(v) === fileName(u)) === i);
  const paragraphs = listing.description.split(/\n\n+/).filter((p) => p.trim());
  // Many excerpts are just the cut-off start of the description; those add nothing.
  const excerpt = listing.shortDescription?.trim() ?? '';
  const tagline =
    /[.!?]$/.test(excerpt) && !listing.description.includes(excerpt.slice(0, 40)) ? excerpt : null;
  const classified = classifyFacilities(listing.facilitiesList);
  const facilitySections = FACILITY_SECTION_ORDER.filter((cat) => classified[cat].length > 0);
  const coords: [number, number] | null =
    listing.latitude != null && listing.longitude != null ? [listing.latitude, listing.longitude] : null;
  const lokasi = { nama: listing.name, alamat: listing.address, coords };
  const mapsHref = listing.googleMapsUrl || googleMapsHref(lokasi);
  const whatsapp = nomorWhatsapp(listing.whatsapp);
  const phoneHref = listing.phone ? `tel:${listing.phone.replace(/[^\d+]/g, '')}` : null;
  const price = listing.priceRange ? (PRICE_RANGE_LABEL[listing.priceRange] ?? listing.priceRange) : null;
  const sameHours = summarizeHours(listing.openingHours)?.startsWith('Setiap hari');
  const links = [
    ['Telepon', phoneHref, listing.phone],
    ['WhatsApp', whatsapp && `https://wa.me/${whatsapp}`, 'Kirim pesan'],
    ['Website', listing.websiteUrl, 'Buka website'],
    ['Instagram', listing.instagramUrl, 'Lihat Instagram'],
    ['TikTok', listing.tiktokUrl, 'Lihat TikTok'],
    ['ShopeeFood', listing.shopeeFoodUrl, 'Pesan di ShopeeFood'],
  ].filter((row): row is [string, string, string] => Boolean(row[1]));
  const sections = [
    paragraphs.length > 0 && ['tentang', 'Tentang'],
    listing.menuHighlightsList.length > 0 && ['menu', 'Menu'],
    facilitySections.length > 0 && ['fasilitas', 'Fasilitas'],
    ['lokasi', 'Lokasi & peta'],
    ['ulasan', 'Ulasan'],
    ['kontak', 'Kontak'],
  ].filter((x): x is [string, string] => Boolean(x));
  const baris = 'flex justify-between gap-4 border-b border-garis py-[11px]';

  return (
    <>
      <div className="wadah pt-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 [&>nav]:mb-0">
          <Breadcrumb
            items={[
              { label: 'Beranda', href: '/' },
              { label: 'Jelajah', href: '/tempat-makan' },
              ...(listing.city ? [{ label: listing.city.name, href: `/kota/${listing.city.slug}` }] : []),
              { label: listing.name },
            ]}
          />
          <div className="flex flex-wrap gap-x-[26px]">
            <SimpanTombol slug={listing.slug} nama={listing.name} teks />
            <BagikanTombol judul={listing.name} />
            {mapsHref && (
              <a href={mapsHref} target="_blank" rel="noopener noreferrer" className="tombol-tautan !text-[15px]">
                Google Maps
              </a>
            )}
          </div>
        </div>

        {images.length > 0 ? (
          <GaleriTempat images={images} title={listing.name} />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-[clamp(180px,22vw,300px)] items-end bg-chip p-5 font-judul text-[clamp(32px,5vw,64px)] font-semibold leading-none text-redup md:p-8"
          >
            <span className="line-clamp-2">{listing.name}</span>
          </div>
        )}

        <div className="mt-9 grid items-start gap-x-[clamp(40px,7vw,104px)] gap-y-12 lg:grid-cols-[minmax(0,1fr),360px]">
          <div className="flex min-w-0 flex-col gap-16">
            <header>
              <p className="mb-3 flex flex-wrap gap-x-3 text-[15px]">
                {listing.isFeatured && <span className="font-medium text-aksen">Pilihan Editor</span>}
                {listing.category && (
                  <Link
                    prefetch={false}
                    href={`/kategori/${listing.category.slug}`}
                    className="text-redup transition-colors hover:text-aksen"
                  >
                    {listing.category.name}
                  </Link>
                )}
              </p>
              <h1
                className={`judul-1 break-words ${listing.name.length > 24 ? '!text-[clamp(42px,5vw,72px)]' : ''}`}
              >
                {listing.name}
              </h1>
              {tagline && <p className="mt-3.5 max-w-[660px] text-xl leading-normal text-redup">{tagline}</p>}
              <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-1 font-medium">
                {listing.rating > 0 && (
                  <span>
                    <span aria-hidden="true" className="text-aksen">
                      ★
                    </span>{' '}
                    <span className="sr-only">Rating </span>
                    {listing.rating.toFixed(1).replace('.', ',')}
                  </span>
                )}
                {listing.city && (
                  <Link prefetch={false} href={`/kota/${listing.city.slug}`} className={`py-2.5 ${TAUTAN}`}>
                    {listing.city.name}
                  </Link>
                )}
                {hasCityCategoryHub && listing.city && listing.category && (
                  <Link
                    prefetch={false}
                    href={`/kota/${listing.city.slug}/${listing.category.slug}`}
                    className={`py-2.5 ${TAUTAN}`}
                  >
                    {listing.category.name} di {listing.city.name}
                  </Link>
                )}
                {price && <span>Harga: {price}</span>}
              </div>
              <nav
                aria-label="Bagian halaman"
                className="mt-6 flex gap-6 overflow-x-auto whitespace-nowrap border-y border-garis text-[15px] font-medium [scrollbar-width:none]"
              >
                {sections.map(([id, label]) => (
                  <a key={id} href={`#${id}`} className="py-3.5 transition-colors hover:text-aksen">
                    {label}
                  </a>
                ))}
              </nav>
            </header>

            <AdsterraBanner unit="mobile320x50" mobileOnly />

            {paragraphs.length > 0 && (
              <section id="tentang" className="scroll-mt-5">
                <h2 className={JUDUL}>Tentang tempat ini</h2>
                <div className="max-w-[660px] space-y-4">
                  {paragraphs.map((para, idx) => (
                    <p key={idx} className={idx === 0 ? 'text-[19px] leading-[1.55]' : 'text-redup'}>
                      {para}
                    </p>
                  ))}
                </div>
              </section>
            )}

            {listing.menuHighlightsList.length > 0 && (
              <section id="menu" className="scroll-mt-5">
                <h2 className={JUDUL}>Menu unggulan</h2>
                <ul className="grid gap-x-6 border-t border-garis sm:grid-cols-2">
                  {listing.menuHighlightsList.map((item, idx) => (
                    <li key={idx} className="border-b border-garis py-4 text-lg font-medium leading-snug">
                      {item}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {facilitySections.length > 0 && (
              <section id="fasilitas" className="scroll-mt-5">
                <h2 className={JUDUL}>Fasilitas</h2>
                <div className="border-t border-garis">
                  {facilitySections.map((cat) => (
                    <div key={cat} className="grid gap-x-6 gap-y-2.5 border-b border-garis py-[18px] sm:grid-cols-[170px,1fr]">
                      <h3 className="!font-sans text-redup">{FACILITY_SECTION_LABELS[cat]}</h3>
                      <ul className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
                        {classified[cat].map((item) => (
                          <li key={item} className="flex gap-2.5">
                            <svg
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              aria-hidden="true"
                              className="mt-1 flex-none text-aksen"
                            >
                              <path d="M5 12.5l4.5 4.5L19 7.5" />
                            </svg>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-sm text-redup">
                  Dirangkum dari data publik dan bisa berubah. Pastikan lagi ke tempatnya sebelum datang.
                </p>
              </section>
            )}

            <section id="lokasi" className="scroll-mt-5">
              <h2 className={JUDUL}>Lokasi &amp; peta</h2>
              <div className="relative mb-4 h-[300px] bg-chip md:h-[380px]">
                <PetaTempat {...lokasi} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <address className="min-w-0 max-w-[420px] not-italic leading-normal">
                  <span className="font-medium">{listing.name}</span>
                  <br />
                  {listing.address}
                </address>
                <div className="flex flex-wrap items-center gap-x-[26px] gap-y-2">
                  {mapsHref && (
                    <a href={mapsHref} target="_blank" rel="noopener noreferrer" className="tombol-tautan !text-[15px]">
                      Buka di Google Maps
                    </a>
                  )}
                  <a
                    href={ruteHref(lokasi)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tombol-gelap !min-h-[44px] !px-4 !text-[15px]"
                  >
                    Rute
                  </a>
                </div>
              </div>
            </section>

            <section id="ulasan" className="scroll-mt-5">
              <h2 className={JUDUL}>Ulasan</h2>
              <Ulasan slug={listing.slug} nama={listing.name} />
            </section>
          </div>

          <aside id="kontak" className="min-w-0 scroll-mt-5 lg:sticky lg:top-5">
            {whatsapp && (
              <PesanMeja nama={listing.name} nomor={whatsapp} jam={jamPerHari(listing.openingHours)} />
            )}
            <div className={whatsapp ? 'mt-7' : 'bg-lembut p-6'}>
              <h2 className="judul-3 mb-2">Kontak &amp; info</h2>
              <dl className="text-[15px]">
                {openingHours.length > 0 && (
                  <div className={baris}>
                    <dt className="text-redup">Jam buka</dt>
                    <dd className="text-right">
                      {sameHours ? (
                        summarizeHours(listing.openingHours)
                      ) : (
                        <ul>
                          {openingHours.map(({ label, hours }) => (
                            <li key={label}>
                              {label && `${label}, `}
                              {hours}
                            </li>
                          ))}
                        </ul>
                      )}
                    </dd>
                  </div>
                )}
                {links.map(([label, href, teks]) => (
                  <div key={label} className={`${baris} items-center !py-0`}>
                    <dt className="text-redup">{label}</dt>
                    <dd className="text-right">
                      <a
                        href={href}
                        {...(href.startsWith('tel:') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                        className={`inline-flex min-h-[44px] items-center ${TAUTAN}`}
                      >
                        {teks}
                      </a>
                    </dd>
                  </div>
                ))}
                {links.length === 0 && (
                  <div className={baris}>
                    <dt className="text-redup">Kontak</dt>
                    <dd className="text-right">Belum tercatat</dd>
                  </div>
                )}
              </dl>
              <p className="mt-3 text-sm text-redup">
                Ada yang keliru?{' '}
                <Link prefetch={false} href="/koreksi-data" className="underline underline-offset-4 hover:text-aksen">
                  Kasih tahu kami
                </Link>
              </p>
            </div>
            <AdsterraBanner className="mt-6" />
          </aside>
        </div>

        <AdsterraNative className="mt-12" />
      </div>

      {relatedItems.length > 0 && (
        <section className="wadah pt-bagian">
          <h2 className="judul-2 mb-7">Tempat serupa</h2>
          <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {relatedItems.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </section>
      )}

      {relatedArticles.length > 0 && (
        <section className="wadah pt-bagian">
          <h2 className="judul-2 mb-7">Dibahas di blog</h2>
          <div className="grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {relatedArticles.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}

      {(whatsapp || phoneHref || mapsHref) && (
        <div className="sticky bottom-0 z-10 mt-12 flex items-center justify-between gap-4 border-t border-garis bg-white px-5 py-3 lg:hidden">
          <span className="min-w-0 leading-snug">
            <span className="block truncate font-medium">{listing.name}</span>
            <span className="block truncate text-sm text-redup">
              {[listing.category?.name, price].filter(Boolean).join(', ')}
            </span>
          </span>
          {whatsapp ? (
            <a href="#kontak" className="tombol-utama !min-h-[48px] flex-none">
              Pesan meja
            </a>
          ) : phoneHref ? (
            <a href={phoneHref} className="tombol-utama !min-h-[48px] flex-none">
              Telepon
            </a>
          ) : (
            <a
              href={mapsHref ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="tombol-utama !min-h-[48px] flex-none"
            >
              Buka peta
            </a>
          )}
        </div>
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
