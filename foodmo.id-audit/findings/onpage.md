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
