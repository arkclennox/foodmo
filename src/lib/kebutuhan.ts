/** Reasons to go out. Each one is a facility value that really exists in the data. */
export const KEBUTUHAN = [
  {
    label: 'Kerja pakai laptop',
    teks: 'Nyaman untuk buka laptop',
    facility: 'Cocok untuk bekerja menggunakan laptop',
    ikon: 'M5 5h14v10H5zM2 19h20',
  },
  {
    label: 'Bawa anak',
    teks: 'Cocok untuk si kecil',
    facility: 'Cocok untuk anak-anak',
    ikon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5v.5M15 9.5v.5',
  },
  {
    label: 'Ramai-ramai',
    teks: 'Datang satu rombongan',
    facility: 'Berkelompok',
    ikon: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M17 11a2.5 2.5 0 1 0 0-5M2 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1M17 14a5 5 0 0 1 5 5v1',
  },
  {
    label: 'Makan sendiri',
    teks: 'Satu kursi juga cukup',
    facility: 'Makan sendiri',
    ikon: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M5 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1',
  },
  {
    label: 'Sarapan',
    teks: 'Isi perut sebelum mulai hari',
    facility: 'Sarapan',
    ikon: 'M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a3 3 0 0 1 0 6h-2M8 3v3M12 3v3',
  },
  {
    label: 'Duduk di luar',
    teks: 'Ada tempat duduk terbuka',
    facility: 'Tempat duduk di area terbuka',
    ikon: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19',
  },
  {
    label: 'Pesan meja dulu',
    teks: 'Menerima reservasi',
    facility: 'Menerima reservasi',
    ikon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  },
  {
    label: 'Cari yang tenang',
    teks: 'Enak buat ngobrol',
    facility: 'Tenang',
    ikon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z',
  },
] as const;

export const kebutuhanHref = (facility: string) =>
  `/tempat-makan?${new URLSearchParams({ facility }).toString()}`;
