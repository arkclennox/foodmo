-- Jalankan di SQLite master (VPS) setelah backup. Belum dijalankan.
-- 1. Lihat dulu jumlah dan contohnya:
SELECT count(*) FROM Listing WHERE metaTitle LIKE '%: Menu, Alamat & Jam Buka%' OR metaTitle LIKE '%Foodmo%';
SELECT slug, metaTitle, openingHours FROM Listing WHERE metaTitle LIKE '%: Menu, Alamat & Jam Buka%' OR metaTitle LIKE '%Foodmo%' LIMIT 30;
-- 2. Bila hasilnya sesuai, kosongkan agar template kode yang dipakai:
-- UPDATE Listing SET metaTitle = NULL WHERE metaTitle LIKE '%: Menu, Alamat & Jam Buka%' OR metaTitle LIKE '%Foodmo%';
