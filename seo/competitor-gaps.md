# Competitor Gaps: foodmo.id (pulled 2026-12-19, source=websearch)

No Ahrefs or DataForSEO access in this pull. The SERPs below come from a US-based web search engine, not google.co.id, so ranks are indicative only. There are no traffic, value or backlink numbers. Re-run with an Ahrefs CSV export (`seo/data/ahrefs/`) or Search Console data before treating the order as final.

## Queries sampled

| Query shape | Example | Who holds page 1 |
|---|---|---|
| `kuliner [kota]` | kuliner jember tempat makan | JawaPos (several URLs), Mojok Terminal (many), detikJatim, Grab food blog, Pinhome Info Area, TimesIndonesia |
| `[makanan] di [kota]` | bakso di jakarta rekomendasi | CNN Indonesia, Kumparan (2×), Moladin, JawaPos, Orami, HaiBunda, Akurat, Kapanlagi, Liputan6 |
| `warung makan [kota] alamat` | warung makan surabaya alamat | detikJatim (4×), Orami, IDN Times, Pinhome, Popmama, Grab, Liputan6, Mojok, JawaPos |
| `tempat makan di [kota]` | tempat makan di banjarmasin | Pinhome `/info-area/tempat-makan-di-banjarmasin/`, JawaPos, iNews regional (3×), detikKalimantan, Mamikos `/info/` (3 pages), Wanderlog, Mojok |
| `cafe di [kota] [modifier]` | cafe di malang murah | Liputan6, Orami, Rumah123 `/explore/kota-malang/cafe-di-malang/`, Merdeka, TripAdvisor, Grab, HaiBunda |
| `direktori tempat makan` | direktori tempat makan restoran cafe indonesia | Chope (restaurant index), TripAdvisor, Trip.com, Pergikuliner |
| `[nama tempat] alamat` | 1/15 coffee menteng alamat jam buka | Time Out, Wanderlog (3 hostnames), Mapstr, TripAdvisor (several locales), Manual.co.id, Chope, Lonely Planet |
| `[nama tempat] [kota] alamat` | soto banjar h anang banjarmasin alamat | detikKalimantan, Indonesia.travel (many locales), Trip.com (2 listings), Lonely Planet |
| brand | foodmo.id | foodmo.id did not appear at all |

## Competitor groups

1. **News and lifestyle listicles** (JawaPos, detik regional, Mojok, Orami, Kumparan, Liputan6, IDN Times, Popmama, HaiBunda, iNews). They own the category × city head terms. Format: "N Rekomendasi [makanan] di [kota]", one H2 per place with address, hours and price, a date in the title. They are hard to outrank on authority, but their data is stale (articles from 2020–2025, and they say so themselves).
2. **Programmatic city guides on property sites** (Pinhome `/info-area/<kota>/<topik>`, Mamikos `/info/<topik>-<kota>`, Rumah123 `/explore/<kota>/<topik>`). These are the closest peers to foodmo: templated pages per city and topic that still rank next to the news sites. Mamikos paginates with `?halaman=2`, and those pages get indexed.
3. **Venue directories** (TripAdvisor, Wanderlog, Trip.com, Chope, Mapstr, Pergikuliner, Time Out). They own single-venue queries, mostly in English or for well-known places in Jakarta and Bali. Wanderlog also ranks a city list (`/list/geoCategory/...`) for Banjarmasin.
4. **Delivery platforms** (Grab food blog / GrabFood articles). Editorial pages per city and dish, with a link to order.

## Gaps

| Priority | Topic / query shape | Best competitor URL | Who ranks | foodmo today | Type |
|---|---|---|---|---|---|
| 1 | `[kategori] di [kota]` (bakso di jakarta, soto banjar di banjarmasin, cafe di malang) | https://www.pinhome.id/info-area/tempat-makan-di-banjarmasin/ | listicles + Pinhome/Rumah123 | No page; city page links to `?city=` URLs that robots.txt blocks | New Page (roadmap #4) |
| 2 | `tempat makan di [kota]` / `kuliner [kota]` | https://www.pinhome.id/info-area/tempat-makan-di-banjarmasin/ | Pinhome, Mamikos, JawaPos | `/kota/<slug>` exists, title is now "Kuliner X: N Tempat Makan & Cafe" | Refresh: lead with a numbered top list (address, hours, price) before the grid |
| 3 | `[nama tempat] alamat` / `jam buka` | https://wanderlog.com/place/details/1323920/115-coffee-menteng | Wanderlog, TripAdvisor, Trip.com, Time Out | Listing page exists; hours present on 1 listing, price on 208 | Refresh (roadmap #6) |
| 4 | Branch and city disambiguation ("H. Anang" Banjarmasin vs Banjarbaru) | https://www.detik.com/kalimantan/kuliner/d-7927246/7-tempat-makan-soto-banjar-enak-dan-populer-di-banjarmasin | detik, Indonesia.travel, Trip.com disagree on address | Unknown | Refresh: show district/kecamatan and other branches on listing pages |
| 5 | Modifier pages: `24 jam`, `murah`, `dekat stasiun/kampus/bandara`, `untuk keluarga` | https://www.detik.com/jatim/kuliner/d-6889342/10-warteg-24-jam-di-surabaya | detik, Popmama, Pinhome, JawaPos, Liputan6 | No data fields for most of these (hours are almost empty) | Later: needs hours, price and coordinates first |
| 6 | `makanan khas [kota]` | https://www.pinhome.id/info-area/makanan-khas-jember | Pinhome, Mojok | Blog only | New Page (blog) per city, linking to matching listings |

## What the winning pages have in common
- The count is in the title ("16 Rekomendasi…", "10 Warteg 24 Jam…"), and often the year.
- Each place gets its own H2, followed by its address, hours and price range. A bare card grid does not match this format.
- Many have a dated "cek ulang sebelum berkunjung" note. Fresher data than the news articles is foodmo's main angle.

## Next
- Build roadmap #4 (`/kota/<kota>/<kategori>`) in the listicle format above: count in the title, a numbered list with address/hours/price, then the full grid.
- Check that foodmo.id is indexed at all: run `site:foodmo.id` on google.co.id and verify Search Console (roadmap #8).
- Re-pull this with Ahrefs (`organic-competitors` + `top-pages` for pinhome.id/info-area and mamikos.com/info) to get traffic numbers.

## Shipped
- Roadmap #4 (`/kota/<kota>/<kategori>`): 236 static city × category pages covering 4,745 listings, with count in title, numbered top-10 listicle (address, rating, price, hours), full filterable grid, `ItemList` + `BreadcrumbList` schema, city-page internal links, and `sitemap-city-categories.xml`.
- Gap #2 (`/kota/<slug>`): added numbered top-10 listicle (category, address, rating, price, hours/phone, summary) + `ItemList` JSON-LD before the full grid on page 1, plus `titleCase` on category H1s.
- Roadmap #6 (intro rewrite): rewrote all 5,189 listing descriptions with district-aware (`Kecamatan`) local facts; templated `"merupakan tempat usaha kuliner"` intros 1,286 → 0, thin `<100` char listings 9 → 0.
