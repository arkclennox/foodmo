# Audit SEO foodmo.id (23 Desember 2026)

## Kesimpulan
**Skor 57,4 dari 100.** Fondasi teknis FoodMo rapi, tetapi situs live masih memuat rating rekayasa di schema, janji jam buka yang kosong, dan ratusan tautan ke 404. Pengungkit terbesar minggu ini adalah men-deploy perbaikan yang sudah ada di komputer lokal, setelah satu regresi di dalamnya diperbaiki. Setelah itu, hambatan utamanya adalah 5.333 listing yang kalimatnya nyaris seragam.

Skor per kategori adalah penilaian auditor berdasarkan bukti di bawah, bukan keluaran alat.

## Cakupan dan batasan
| Sumber | Cakupan |
|---|---|
| Build lokal 21 Des | 6.872 file HTML, semua diperiksa |
| Situs live | 111 halaman crawl, 120 listing acak, 20 URL paginasi |
| Sitemap | 5.742 URL |

- Tidak ada akses GSC, GA4, CrUX, Bing, atau DataForSEO: trafik, indeks, dan CWV lapangan tidak terukur.
- Crawl live berhenti di 111 dari maksimum 300 halaman; cakupan penuh berasal dari 6.872 file build lokal 21 Desember, ditambah sampel live.
- WebSearch bukan google.co.id; posisi hanya indikasi.
- Lighthouse dijalankan sekali per halaman di mesin yang kelebihan beban; hanya bobot dan CLS yang layak dipakai.
- Backlink tidak dinilai: Common Crawl tidak memberi hasil dalam batas waktu.
- Audit dikerjakan langsung tanpa subagent spesialis karena beban mesin; analisis SXO/persona tidak dilakukan.

## Skor
| Kategori | Bobot | Skor | Poin |
|---|---|---|---|
| Technical SEO | 22% | 62 | 13.6 |
| Content Quality | 23% | 46 | 10.6 |
| On-Page SEO | 20% | 56 | 11.2 |
| Schema / Structured Data | 10% | 52 | 5.2 |
| Performance (CWV) | 10% | 55 | 5.5 |
| AI Search Readiness | 10% | 74 | 7.4 |
| Images | 5% | 78 | 3.9 |

## Peluang kata kunci
Volume tidak terukur. "Not tested" berarti belum dicek posisinya.

| Kata kunci | Klaster | Posisi | Peluang | URL |
|---|---|---|---|---|
| bakso enak di semarang | Kategori × kota | Not in top results (WebSearch) | High | /kota/semarang/bakso |
| tempat makan di jember | Kota | Not in top results (WebSearch) | Medium | /kota/jember |
| tempat makan baru surabaya desember 2026 | Pembukaan baru | Not in top results (WebSearch) | High | /blog/tempat-makan-baru-di-surabaya-desember-2026-ing-madya-dan-yoshinoya-galaxy-mall |
| kedai kopi di medan buka 24 jam | Jam buka | Not in top results (WebSearch) | Medium | /kota/medan/kedai-kopi |
| foodmo | Merek | Not in top results (WebSearch) | High | / |
| bakso di jakarta | Kategori × kota | Not tested in this audit | Medium | /kota/jakarta/bakso |
| nasi goreng di jakarta | Kategori × kota | Not tested in this audit | Medium | /kota/jakarta/nasi-goreng |
| kedai kopi di jakarta selatan | Kategori × kota | Not tested in this audit | Medium | /kota/jakarta-selatan/kedai-kopi |
| cafe di yogyakarta | Kategori × kota | Not tested in this audit | Medium | /kota/yogyakarta/kafe |
| cafe di depok | Kategori × kota | Not tested in this audit | High | /kota/depok/kafe |
| kedai kopi di solo | Kategori × kota | Not tested in this audit | High | /kota/solo/kedai-kopi |
| restoran bakso di lumajang | Kategori × kota | Not tested in this audit | High | /kota/lumajang/restoran-bakso |
| restoran bakso di probolinggo | Kategori × kota | Not tested in this audit | High | /kota/probolinggo/restoran-bakso |
| kuliner kulon progo | Kota | Not tested in this audit | High | /kota/kulon-progo |
| kuliner situbondo | Kota | Not tested in this audit | High | /kota/situbondo |

## Pertanyaan pencari (disimpulkan, bukan dari kotak PAA)
| Pertanyaan | Terjawab | URL |
|---|---|---|
| Bakso apa yang enak di Semarang? | Ya | https://www.foodmo.id/kota/semarang/bakso |
| Kedai kopi mana di Medan yang buka 24 jam? | Belum | https://www.foodmo.id/kota/medan/kedai-kopi |
| Tempat makan apa yang baru buka di Surabaya? | Ya | https://www.foodmo.id/blog/tempat-makan-baru-di-surabaya-desember-2026-ing-madya-dan-yoshinoya-galaxy-mall |

## Kompetitor dan celah konten
| Dimensi | FoodMo | JawaPos, Grab, Wanderlog | Unggul |
|---|---|---|---|
| Format halaman kota × makanan | Daftar 10 teratas + grid, 236 halaman | Artikel listicle bertanggal, jam buka per tempat | Competitors |
| Cakupan tempat | 5.333 listing | Umumnya 3-16 tempat per artikel | foodmo.id |

| Topik | Alasan | Prioritas |
|---|---|---|
| Halaman "tempat makan baru" bulanan per kota | Hasil teratas adalah daftar bulanan What's New Indonesia; FoodMo punya data pembukaan baru | High |
| Filter jam: buka 24 jam per kota | Dikuasai Popmama dan JawaPos; butuh data jam yang lengkap | Medium |
| Harga dan menu di listing | Hanya 227 dari 5.199 listing build punya kisaran harga; artikel Grab menampilkan jam dan cara pesan | High |

## Search & Entity Grounding Check (WebSearch Proxy)
foodmo.id tidak muncul di satu pun dari 6 kueri:
- `site:foodmo.id`
- `FoodMo direktori restoran cafe warung makan Indonesia foodmo.id`
- `bakso enak di Semarang rekomendasi alamat jam buka`
- `tempat makan di Jember rekomendasi 2026`
- `tempat makan baru Surabaya Desember 2026`
- `kedai kopi di Medan buka 24 jam wifi`

## Perbaikan siap pakai
Lihat folder [fixes](fixes/README.md).

## Temuan per kategori

### Technical SEO (62)
Sudah baik: HTTPS dan redirect apex/http ke www 301; URL tak dikenal membalas 404 asli; Konten utama ada di HTML tanpa JavaScript; Canonical benar di semua 6.871 halaman build (kecuali 404); Googlebot dan bingbot mendapat 200.

**[High] 183 tautan paginasi kota × kategori berujung 404**

Halaman seperti /kota/jakarta/bakso menautkan /kota/jakarta/bakso/halaman/2 dst., tetapi rute itu tidak pernah dibuat. 20 dari 20 URL yang diuji live membalas 404. Pengunjung dan crawler hanya bisa melihat 12 listing pertama. Sumber: basePath di src/app/kota/[slug]/[category]/page.tsx:268 dan src/components/DirectoryLayout.tsx:31.

- Perbaikan: Tambah rute src/app/kota/[slug]/[category]/halaman/[page]/page.tsx, meniru /kota/[slug]/halaman/[page].
- Cek: curl /kota/jakarta/bakso/halaman/2 membalas 200 dengan canonical sendiri

**[High] Perbaikan SEO lokal belum tayang, dan satu di antaranya akan merusak beranda**

12 file terlacak yang berubah (rating palsu dihapus, geo, tautan hub, og:image default, sitemap di robots.txt, _redirects) belum di-commit dan belum ada di situs live. Filter baru di src/app/kategori/[slug]/page.tsx juga menghapus kategori kosong, sehingga tautan Cafe, Warung Makan, dan Kopi di beranda akan menjadi 404.

- Perbaikan: Perbaiki CategoryQuickLinks dulu, lalu commit dan deploy. Tarik database VPS sebelum build (npm run db:pull-vps, build dengan USE_LOCAL_SQLITE=1): master sekarang SQLite di VPS, sedangkan .env.local membuat build memakai prisma/foodmo.db lokal, yang kekurangan 134 listing yang sudah live.
- Cek: Listing lama tidak lagi memuat aggregateRating; tautan beranda 200

**[High] Status indeks Google tidak diketahui**

foodmo.id tidak muncul di pencarian site: maupun nama merek. Alat pencarinya bukan Google Indonesia, jadi ini indikasi, bukan bukti.

- Perbaikan: Verifikasi domain di Google Search Console, kirim /sitemap.xml, lalu cek laporan Pages.
- Cek: Laporan Pages menunjukkan jumlah URL terindeks

**[Medium] lastmod sitemap tidak bisa dipercaya**

5.080 dari 5.333 listing bertanggal 2026-12-21 (penulisan massal), sedangkan semua kota dan kategori bertanggal 2024-12-09 walau isinya berubah.

- Perbaikan: Untuk kota dan kategori, pakai updatedAt terbaru dari listing di dalamnya.
- Cek: lastmod kota mengikuti listing terbaru

**[Low] Header keamanan tidak ada**

HSTS, X-Content-Type-Options, Referrer-Policy, dan pembatas framing tidak dikirim.

- Perbaikan: Tempel blok _headers dari fix kit.
- Cek: curl -I menampilkan header

### Content Quality (46)
Sudah baik: Deskripsi listing median 137 kata dengan alamat dan fasilitas nyata; 35 artikel blog, median 992 kata; Ada halaman editorial, koreksi data, dan kontak.

**[High] Deskripsi listing nyaris seragam**

Setelah nama, alamat, kota, dan kategori dihapus, 66,5% dari 400 listing sampel punya kemiripan trigram di atas 0,5 dengan listing lain. Lima ribu halaman dengan pola kalimat sama berisiko dilewati Google dan mendekati definisi scaled content abuse.

- Perbaikan: Jangan tulis ulang massal. Isi fakta unik (jam, harga, menu andalan) untuk 300 listing teratas; noindex listing tanpa fakta tambahan bila GSC menunjukkan banyak "Crawled, currently not indexed".
- Cek: Rasio terindeks di GSC naik setelah pengayaan

**[High] Judul menjanjikan Jam Buka yang tidak ada**

39 dari 120 listing live yang disampel memakai "Jam Buka" di judul tetapi tidak menampilkan jam apa pun. Teksnya berasal dari metaTitle di database VPS, bukan dari template kode.

- Perbaikan: Kosongkan metaTitle hasil massal agar kode memakai template yang hanya menyebut Jam Buka bila datanya ada.
- Cek: Sampel ulang 120 listing: 0 janji kosong

**[Medium] Kota listing tidak cocok dengan alamat**

633 dari 5.199 listing build tidak menyebut kotanya di alamat. Sebagian wajar (Solo/Surakarta), sebagian keliru: Vier Cafe di Tambaksari dan Pink Coffee 99 di Wonokromo sama-sama ditandai "Surabaya Utara".

- Perbaikan: Tinjau pecahan Surabaya, Jakarta, dan Bandung; petakan berdasarkan kecamatan atau gabungkan ke kota induk.
- Cek: Sampel 50 alamat cocok dengan kotanya

**[Medium] Artikel tanpa penulis nyata**

Semua 35 artikel ditulis "Tim Foodmo".

- Perbaikan: Cantumkan editor asli dengan halaman profil bila ada orangnya.
- Cek: Artikel menampilkan nama dan tautan profil

**[Low] Listing ganda**

4 pasang listing punya nama dan alamat sama, misalnya blue-doors-dharmawangsa dan -2.

- Perbaikan: Gabungkan dan tambah redirect 301.
- Cek: URL ganda membalas 301

### On-Page SEO (56)
Sudah baik: Setiap halaman punya tepat satu H1 dan meta description; Halaman kota × kategori memuat jumlah tempat di judul dan daftar 10 teratas; Tidak ada meta description ganda di build.

**[High] Tombol Cafe, Warung Makan, dan Kopi di beranda menuju halaman kosong**

Ketiganya membuka halaman noindex berjudul "Daftar 0 Cafe di Indonesia" dan sejenisnya. Sumber: src/components/SearchBar.tsx:42, 43, dan 48. Datanya ada di /kategori/kafe dan /kategori/kedai-kopi.

- Perbaikan: Arahkan Cafe ke /kategori/kafe dan Kopi ke /kategori/kedai-kopi; ganti Warung Makan dengan slug kategori yang berisi listing.
- Cek: Ketiga tautan membuka halaman dengan listing

**[Medium] Judul terlalu panjang dan merek dobel**

84 dari 120 judul listing live lebih dari 60 karakter, dan 19 memuat merek dua kali ("| Foodmo · FoodMo").

- Perbaikan: Kosongkan metaTitle massal dan buang sufiks Foodmo saat menyimpan lewat API.
- Cek: Tidak ada judul dengan "Foodmo ·"

**[Medium] Listing kekurangan tautan masuk**

Median tautan masuk per listing hanya 3, dan 0 dari 120 listing live menautkan halaman kota × kategori. Perbaikannya sudah ada di kode lokal.

- Perbaikan: Deploy perubahan lokal dan perbaiki paginasi.
- Cek: Listing live memuat tautan "Bakso di Jakarta"

### Schema / Structured Data (52)
Sudah baik: Restaurant, BreadcrumbList, ItemList, dan BlogPosting valid sebagai JSON; Tidak ada JSON-LD rusak di 6.872 file.

**[Critical] Rating rekayasa di schema**

115 dari 120 listing live menulis aggregateRating dengan ratingCount 1. Angka 4,6 itu berasal dari sumber publik, bukan satu ulasan di FoodMo. Ini melanggar pedoman review snippet Google dan berisiko tindakan manual. Kode lokal sudah menghapusnya, tetapi belum tayang.

- Perbaikan: Deploy src/app/tempat-makan/[slug]/page.tsx versi lokal.
- Cek: grep aggregateRating di listing live kosong

**[Medium] Jam buka tidak masuk schema**

Jam sudah tampil di sebagian listing, tetapi openingHoursSpecification tidak dihasilkan dari field openingHours.

- Perbaikan: Hasilkan openingHoursSpecification hanya bila data jam valid.
- Cek: Rich Results Test membaca jam

**[Low] Organization tanpa sameAs**

Entitas FoodMo tidak menautkan profil resmi mana pun.

- Perbaikan: Tambah sameAs setelah URL profil dikonfirmasi pemilik.
- Cek: sameAs berisi profil resmi

### Performance (CWV) (55)
Sudah baik: CLS 0 di kedua halaman uji; Gambar immutable dan umumnya WebP.

**[Medium] Iklan dan peta memberatkan halaman listing**

Listing uji berbobot 2.637 KiB; sekitar 1 MB dari jaringan iklan dan 460 KB dari Google Maps. Halaman kota 583 KiB. Lighthouse memberi LCP 7,2 dtk dan TBT 4,1 dtk, tetapi mesin uji sangat sibuk (load 84-250 di 8 core), jadi angka waktunya tidak bisa dijadikan patokan.

- Perbaikan: Muat peta setelah diklik dan tunda skrip iklan sampai halaman selesai dimuat.
- Cek: Bobot listing di bawah 1.500 KiB

**[Medium] Iklan bergaya undian di bawah alamat**

Pada layar mobile, iklan "YOUR Lucky Day? Free Spin" muncul tepat sebelum deskripsi.

- Perbaikan: Blokir kategori judi/undian di dasbor Adsterra dan pindahkan unit ke bawah informasi utama.
- Cek: Tangkapan layar ulang tanpa iklan undian

### AI Search Readiness (74)
Sudah baik: OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot mendapat 200; GPTBot diblokir (403) dan crawler training lain dilarang di robots.txt; Konten terbaca tanpa JavaScript.

**[Medium] Merek belum dikenali**

Tidak ada hasil tentang FoodMo di dua pencarian merek; mesin malah menyebut Foodmagz, Zomato, dan Qraved.

- Perbaikan: Buat profil resmi yang konsisten dan dapatkan sebutan dari media kuliner lokal.
- Cek: Pencarian merek menampilkan foodmo.id

**[Info] llms.txt tidak ada**

Google mengabaikan berkas ini, jadi bukan prioritas.

- Perbaikan: Opsional.
- Cek: Tidak perlu

### Images (78)
Sudah baik: Tidak ada gambar tanpa alt di build; 58 dari 60 gambar utama listing live termuat; median 93 KB.

**[Low] Sebagian gambar menumpang Google dan gagal**

1 dari 60 gambar utama sampel di-hotlink dari lh3.googleusercontent.com dan membalas 403.

- Perbaikan: Pindahkan semua gambar hotlink ke R2.
- Cek: Tidak ada src googleusercontent.com di listing

**[Low] og:image kosong**

11 dari 120 listing live tidak punya og:image. Fallback sudah ada di kode lokal.

- Perbaikan: Ikut ter-deploy bersama perubahan lokal.
- Cek: og:image ada di semua listing
