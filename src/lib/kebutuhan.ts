/** Reasons to go out. Each one is a facility value that really exists in the data. */
export const KEBUTUHAN = [
  { label: 'Kerja pakai laptop', teks: 'Nyaman untuk buka laptop', facility: 'Cocok untuk bekerja menggunakan laptop' },
  { label: 'Bawa anak', teks: 'Cocok untuk si kecil', facility: 'Cocok untuk anak-anak' },
  { label: 'Ramai-ramai', teks: 'Datang satu rombongan', facility: 'Berkelompok' },
  { label: 'Makan sendiri', teks: 'Satu kursi juga cukup', facility: 'Makan sendiri' },
  { label: 'Sarapan', teks: 'Isi perut sebelum mulai hari', facility: 'Sarapan' },
  { label: 'Duduk di luar', teks: 'Ada tempat duduk terbuka', facility: 'Tempat duduk di area terbuka' },
  { label: 'Pesan meja dulu', teks: 'Menerima reservasi', facility: 'Menerima reservasi' },
  { label: 'Cari yang tenang', teks: 'Enak buat ngobrol', facility: 'Tenang' },
] as const;

export const kebutuhanHref = (facility: string) =>
  `/tempat-makan?${new URLSearchParams({ facility }).toString()}`;
