import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Breadcrumb } from '@/components/Breadcrumb';
import { ListingCard } from '@/components/ListingCard';
import { ImageGallery } from '@/components/ImageGallery';
import {
  ClockIcon,
  GlobeIcon,
  GoogleMapsIcon,
  InstagramIcon,
  MapPinIcon,
  PhoneIcon,
  ShopeeFoodIcon,
  StarIcon,
  TiktokIcon,
  WhatsappIcon,
} from '@/components/icons';
import { findListingBySlug, listRelatedListings } from '@/lib/queries';
import { parseJsonObject } from '@/lib/json-fields';
import { PRICE_RANGE_LABEL, THIN_CONTENT_THRESHOLDS } from '@/lib/constants';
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
  const hours = parseJsonObject<Record<string, string>>(listing.openingHours);
  const hasHours = !!hours && Object.keys(hours).length > 0;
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

const DAY_LABELS: Record<string, string> = {
  monday: 'Senin',
  tuesday: 'Selasa',
  wednesday: 'Rabu',
  thursday: 'Kamis',
  friday: 'Jumat',
  saturday: 'Sabtu',
  sunday: 'Minggu',
  mon: 'Senin',
  tue: 'Selasa',
  wed: 'Rabu',
  thu: 'Kamis',
  fri: 'Jumat',
  sat: 'Sabtu',
  sun: 'Minggu',
};

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await findListingBySlug(slug);
  if (!listing) notFound();

  const openingHours = parseJsonObject<Record<string, string>>(listing.openingHours);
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
  const relatedItems = related.items.filter((i) => i.id !== listing.id).slice(0, 3);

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

  return (
    <div className="section py-8">
      <Breadcrumb
        items={[
          { label: 'Beranda', href: '/' },
          { label: 'Direktori', href: '/tempat-makan' },
          ...(listing.city ? [{ label: listing.city.name, href: `/kota/${listing.city.slug}` }] : []),
          { label: listing.name },
        ]}
      />
      <div className="grid gap-8 lg:grid-cols-[1.4fr,1fr]">
        <div>
          <div className="card overflow-hidden">
            {listing.featuredImageUrl ? (
              <div className="relative aspect-[16/9] w-full">
                <Image
                  src={listing.featuredImageUrl}
                  alt={listing.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover"
                  priority
                />
              </div>
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center bg-soft text-navy">
                <span className="text-lg font-medium">{listing.name}</span>
              </div>
            )}
          </div>
          <div className="mt-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {listing.category && (
                <Link prefetch={false}
                  href={`/kategori/${listing.category.slug}`}
                  className="badge"
                >
                  {listing.category.name}
                </Link>
              )}
              {listing.city && (
                <Link prefetch={false} href={`/kota/${listing.city.slug}`} className="badge-outline">
                  {listing.city.name}
                </Link>
              )}
              {hasCityCategoryHub && listing.city && listing.category && (
                <Link
                  prefetch={false}
                  href={`/kota/${listing.city.slug}/${listing.category.slug}`}
                  className="badge-outline hover:border-navy hover:text-navy"
                >
                  {listing.category.name} di {listing.city.name}
                </Link>
              )}
              {listing.priceRange && (
                <span className="badge-outline">
                  Harga: {PRICE_RANGE_LABEL[listing.priceRange] ?? listing.priceRange}
                </span>
              )}
              {listing.rating > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-navy px-2.5 py-0.5 text-xs font-medium text-white">
                  <StarIcon className="h-3.5 w-3.5 fill-current" />
                  {listing.rating.toFixed(1)}
                </span>
              )}
            </div>
            <h1 className="text-3xl font-semibold text-black sm:text-4xl">
              {listing.name}
            </h1>
            <div className="mt-2 flex items-start gap-2 text-black/70">
              <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{listing.address}</p>
            </div>
            <AdsterraBanner unit="mobile320x50" mobileOnly className="mt-4" />
            <article className="prose prose-navy mt-6 max-w-none text-black/80">
              {listing.description.split(/\n\n+/).map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </article>

            {listing.menuHighlightsList.length > 0 && (
              <section className="mt-8">
                <h2 className="mb-3 text-xl font-semibold text-black">Menu unggulan</h2>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {listing.menuHighlightsList.map((item) => (
                    <li
                      key={item}
                      className="card flex items-center justify-between px-4 py-3 text-sm"
                    >
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {(() => {
              const classified = classifyFacilities(listing.facilitiesList);
              const sections = FACILITY_SECTION_ORDER.filter(
                (cat) => classified[cat].length > 0,
              );
              if (sections.length === 0) return null;
              return (
                <section className="mt-8 space-y-5">
                  {sections.map((cat) => (
                    <div key={cat}>
                      <h2 className="mb-2 text-base font-semibold text-black">
                        {FACILITY_SECTION_LABELS[cat]}
                      </h2>
                      <div className="flex flex-wrap gap-2">
                        {classified[cat].map((item) => (
                          <span key={item} className="badge-outline">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                  <p className="text-xs text-black/50">
                    Informasi fasilitas dirangkum dari data publik dan dapat berubah. Konfirmasi
                    langsung dengan pemilik untuk kepastian.
                  </p>
                </section>
              );
            })()}

            {listing.galleryImagesList.length > 0 && (
              <section className="mt-8">
                <h2 className="mb-3 text-xl font-semibold text-black">Galeri</h2>
                <ImageGallery images={listing.galleryImagesList} title={listing.name} />
              </section>
            )}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="mb-4 text-lg font-semibold text-black">Kontak & Info</h2>
            <div className="flex flex-col gap-2">
              {listing.phone && (
                <a
                  href={`tel:${listing.phone}`}
                  className="btn-secondary flex items-center gap-2 justify-start"
                >
                  <PhoneIcon className="h-4 w-4 text-navy shrink-0" />
                  <span>{listing.phone}</span>
                </a>
              )}
              {listing.whatsapp && (
                <a
                  href={`https://wa.me/${listing.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary flex items-center gap-2 justify-start"
                >
                  <WhatsappIcon className="h-4 w-4 text-navy shrink-0" />
                  <span>WhatsApp</span>
                </a>

              )}
              {listing.websiteUrl && (
                <a
                  href={listing.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary flex items-center gap-2 justify-start"
                >
                  <GlobeIcon className="h-4 w-4 text-navy shrink-0" />
                  <span className="truncate">Kunjungi Website</span>
                </a>
              )}
              {listing.instagramUrl && (
                <a
                  href={listing.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary flex items-center gap-2 justify-start"
                >
                  <InstagramIcon className="h-4 w-4 text-navy shrink-0" />
                  <span className="truncate">Lihat Instagram</span>
                </a>
              )}
              {listing.shopeeFoodUrl && (
                <a
                  href={listing.shopeeFoodUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary flex items-center gap-2 justify-start"
                >
                  <ShopeeFoodIcon className="h-4 w-4 text-navy shrink-0" />
                  <span className="truncate">Pesan di Shopee Food</span>
                </a>
              )}
              {listing.tiktokUrl && (
                <a
                  href={listing.tiktokUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary flex items-center gap-2 justify-start"
                >
                  <TiktokIcon className="h-4 w-4 text-navy shrink-0" />
                  <span className="truncate">Lihat TikTok</span>
                </a>
              )}
              {listing.googleMapsUrl && (
                <a
                  href={listing.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary flex items-center gap-2 justify-start"
                >
                  <GoogleMapsIcon className="h-4 w-4 text-navy shrink-0" />
                  <span className="truncate">Buka di Google Maps</span>
                </a>
              )}
              {!listing.phone && !listing.whatsapp && !listing.websiteUrl && !listing.instagramUrl && !listing.shopeeFoodUrl && !listing.tiktokUrl && !listing.googleMapsUrl && (
                <p className="text-sm text-black/60">
                  Belum ada kontak yang diisi pemilik.
                </p>
              )}
            </div>
          </div>

          {openingHours && Object.keys(openingHours).length > 0 && (
            <div className="card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-black">
                <ClockIcon className="h-5 w-5 text-navy" /> Jam buka
              </h2>
              <ul className="space-y-1.5 text-sm">
                {Object.entries(openingHours).map(([day, hours]) => (
                  <li key={day} className="flex justify-between gap-3">
                    <span className="text-black/80">{DAY_LABELS[day] ?? day}</span>
                    <span className="text-black/60">{hours}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(listing.latitude != null && listing.longitude != null) && (
            <div className="card overflow-hidden">
              <div className="flex items-center gap-2 p-4 pb-0">
                <GoogleMapsIcon className="h-5 w-5 text-navy" />
                <h2 className="text-lg font-semibold text-black">Lokasi</h2>
              </div>
              <div className="p-3">
                <iframe
                  title={`Lokasi ${listing.name}`}
                  className="h-52 w-full rounded-lg border-0"
                  src={`https://maps.google.com/maps?q=${listing.latitude},${listing.longitude}&z=16&output=embed`}
                  loading="lazy"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          <AdsterraBanner />
        </aside>
      </div>

      <AdsterraNative className="mt-12" />

      {relatedItems.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-semibold text-black">Tempat serupa lainnya</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedItems.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </section>
      )}

      {relatedArticles.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-semibold text-black">Artikel terkait</h2>
          <ul className="space-y-2">
            {relatedArticles.map((a) => (
              <li key={a.id}>
                <Link prefetch={false}
                  href={`/blog/${a.slug}`}
                  className="flex items-center justify-between rounded-lg border border-border bg-white p-4 transition hover:border-navy"
                >
                  <span className="font-medium text-black">{a.title}</span>
                  <span className="text-sm text-navy">Baca →</span>
                </Link>
              </li>
            ))}
          </ul>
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
    </div>
  );
}
