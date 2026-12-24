import Link from 'next/link';
import { Logo } from './Header';

const COLUMNS = [
  {
    title: 'Jelajahi',
    links: [
      { href: '/tempat-makan', label: 'Direktori' },
      { href: '/kota', label: 'Semua kota' },
      { href: '/kategori', label: 'Semua kategori' },
      { href: '/blog', label: 'Blog kuliner' },
      { href: '/peta-situs', label: 'Peta situs' },
    ],
  },
  {
    title: 'Pemilik usaha',
    links: [
      { href: '/untuk-restoran', label: 'Daftarkan gratis' },
      { href: '/koreksi-data', label: 'Koreksi data' },
    ],
  },
  {
    title: 'Foodmo',
    links: [
      { href: '/about', label: 'Tentang' },
      { href: '/contact', label: 'Kontak' },
      { href: '/editorial', label: 'Pedoman editorial' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/privacy-policy', label: 'Kebijakan privasi' },
      { href: '/terms-of-service', label: 'Syarat & ketentuan' },
      { href: '/disclaimer', label: 'Disclaimer' },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-bagian bg-lembut">
      <div className="wadah flex flex-wrap gap-x-[72px] gap-y-12 pb-8 pt-16">
        <div className="max-w-[400px] flex-[1_1_320px]">
          <Logo />
          <p className="mb-3 mt-2 text-redup">
            Direktori restoran, kafe, dan warung makan di berbagai kota di Indonesia.
          </p>
          <a href="mailto:hello@foodmo.id" className="tombol-tautan">
            hello@foodmo.id
          </a>
        </div>
        <div className="grid flex-[999_1_480px] grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="mb-1 text-[15px] font-medium">{column.title}</p>
              <ul>
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      prefetch={false}
                      href={link.href}
                      className="flex min-h-[44px] items-center text-[15px] text-redup transition-colors hover:text-aksen md:min-h-[36px]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="basis-full border-t border-garis pt-6 text-sm text-redup">
          © {new Date().getFullYear()} Foodmo
        </p>
      </div>
    </footer>
  );
}
