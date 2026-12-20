# SEO Roast Roadmap: foodmo.id (2026-12-09)

Verdict: 5,189 listing pages, and the site only linked to 12 per city — the static migration hid the rest behind `?page=2`.

Checked: robots.txt is default-allow (Cloudflare adds AI-training blocks on top), the sitemaps return XML (5,332 URLs, all 200), unknown URLs return a real 404, every page has its own canonical except the homepage (fixed), listing content is in the static HTML, thin cities and categories (< 3 listings) are already noindexed and out of the sitemap. No Search Console or backlink data was available for this audit.

| # | Tier | Issue | Revenue impact | Fix | Owner | Status |
|---|---|---|---|---|---|---|
| 1 | REVENUE | Pagination used `?page=2`, which on the static site serves the page-1 HTML. Crawlers saw 12 listings per city, per category and on /tempat-makan; the other ~5,000 listings were reachable only through the sitemap and "Tempat serupa" links | Most listing pages had almost no internal links, so Google crawls and ranks them slowly, and those are the pages that carry the ads | Real pages at `/kota/<slug>/halaman/<n>`, `/kategori/<slug>/halaman/<n>`, `/tempat-makan/halaman/<n>`, each with its own canonical; pagination links point there | agent | shipped |
| 2 | REVENUE | Titles had no search intent: "Kuliner Jember", "Kategori Warung nasi", "Bakso Ayu — Banjarmasin", "Direktori Tempat Makan" | Fewer clicks from search results | "Kuliner Jember: 113 Tempat Makan & Cafe", "Daftar 25 Warung Nasi di Indonesia", "Bakso Ayu Banjarmasin: Alamat", "Direktori Tempat Makan: 5.189 Restoran, Cafe & Warung"; counts come from the same query as the page | agent | shipped |
| 3 | REVENUE | Blog titles doubled the brand ("… \| Foodmo · FoodMo"); homepage had no canonical | Untidy snippets; homepage variants not consolidated | Suffix stripped, canonical added | agent | shipped |
| 4 | REVENUE | "Kategori populer di Jakarta" links go to `/kategori/bakso?city=jakarta`, which robots.txt disallows. There is no page for "bakso di Jakarta" | The most common local query shape ("[makanan] di [kota]") has no page to land on. 236 city × category pairs have 3+ listings (95 have 10+), covering 4,745 listings | Static pages `/kota/<kota>/<kategori>` for pairs with 3+ listings, titled "Bakso di Jakarta: 42 Tempat", linked from the city page instead of the query links | agent | shipped |
| 5 | COMPOUNDING | Cloudflare returns 403 to PerplexityBot (zone setting) | foodmo can't be cited in Perplexity answers | Cloudflare → foodmo.id → AI Crawl Control: allow PerplexityBot; keep training crawlers (GPTBot, CCBot, …) blocked | owner | next |
| 6 | REVENUE | Listing intros are template sentences ("X merupakan tempat usaha kuliner yang beralamat di …" opens 1,286 listings); opening hours exist for 1 listing, price range for 208 | 5,000 near-identical pages; Google indexes a share of them and skips the rest | Lead each listing with its own facts (signature menu, price range, hours) when available; fill hours and price for the top 3 cities first (intros rewritten with district/kecamatan facts; hours/price enrichment still open) | owner | in-progress |
| 7 | COMPOUNDING | Cloudflare Workers Free allows 20,000 files per deploy; this build has 15,060 (after adding 236 `/kota/<kota>/<kategori>` pages) | Each new listing adds ~2 files, so about 2,400 more listings would make deploys fail | Watch the count after each import; past ~18,000, drop the per-page RSC `.txt` files or move to Workers Paid | agent | watch |
| 8 | COMPOUNDING | Indexing and backlinks unknown: no Search Console or Bing Webmaster data | Can't tell which listings Google indexed | Verify the domain in Google Search Console and Bing Webmaster Tools, submit the sitemaps, check "Pages" after 2 weeks | owner | next |

## Fluff (ignore until rows above ship)
- robots.txt has two `User-agent: *` groups (Cloudflare's managed block and the site's own); crawlers merge them, so it works.
- No llms.txt.
- Category names in the database are inconsistently capitalised ("Warung nasi"); titles fix this, page H1s don't.
