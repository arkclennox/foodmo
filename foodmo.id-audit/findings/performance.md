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
