# Deploy dan rute paginasi

Langkah kode (tautan beranda dan rute paginasi) sudah dikerjakan pada 23 Desember 2026. Sisanya:

1. Tarik data master: `npm run db:pull-vps`.
2. Build: `npm run build:static`. `.env.local` sudah memakai SQLite lokal, jadi hasil langkah 1 yang terpakai.
3. Cek jumlah listing di `out/sitemap-listings.xml` minimal 5.333 sebelum deploy.
4. Deploy: `npm run deploy:static` (build ulang lalu deploy).
