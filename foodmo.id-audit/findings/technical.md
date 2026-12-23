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
