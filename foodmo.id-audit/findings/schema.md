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
