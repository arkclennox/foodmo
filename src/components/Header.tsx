'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IkonHati } from './SimpanTombol';

const NAV = [
  { href: '/tempat-makan', label: 'Jelajah' },
  { href: '/kota', label: 'Kota' },
  { href: '/kategori', label: 'Kategori' },
  { href: '/blog', label: 'Blog' },
  { href: '/untuk-restoran', label: 'Untuk Restoran' },
];

export function Header() {
  const pathname = usePathname() ?? '';
  const current = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`) ? ('true' as const) : undefined;

  return (
    <header className="relative z-30 border-b border-garis bg-white">
      <div className="wadah flex h-[75px] items-center justify-between gap-10">
        <Logo />
        <nav aria-label="Navigasi utama" className="hidden flex-1 gap-8 min-[900px]:flex">
          {NAV.map((item) => (
            <Link
              prefetch={false}
              key={item.href}
              href={item.href}
              aria-current={current(item.href)}
              className="flex h-[75px] items-center border-b-2 border-transparent pt-0.5 text-[15px] font-medium transition-colors hover:text-aksen aria-[current=true]:border-aksen"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          prefetch={false}
          href="/tersimpan"
          aria-label="Tempat tersimpan"
          aria-current={current('/tersimpan')}
          className="-mr-6 ml-auto grid h-11 w-11 flex-none place-items-center transition-colors hover:text-aksen aria-[current=true]:text-aksen"
        >
          <IkonHati />
        </Link>
        <Link
          prefetch={false}
          href="/tempat-makan"
          className="tombol-gelap !hidden !min-h-[44px] !px-[18px] !text-[15px] min-[900px]:!inline-flex"
        >
          Cari tempat
        </Link>
        {/* The key closes the menu after a client-side navigation. */}
        <details key={pathname} className="min-[900px]:hidden">
          <summary
            aria-label="Menu"
            className="-mr-2.5 grid h-11 w-11 cursor-pointer list-none place-items-center [&::-webkit-details-marker]:hidden"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d="M3 8h18M3 16h18" />
            </svg>
          </summary>
          <nav
            aria-label="Menu"
            className="absolute inset-x-0 top-full flex flex-col border-b border-garis bg-white px-5 pb-6"
          >
            {NAV.map((item) => (
              <Link
                prefetch={false}
                key={item.href}
                href={item.href}
                aria-current={current(item.href)}
                className="judul-3 border-b border-garis py-4 aria-[current=true]:text-aksen"
              >
                {item.label}
              </Link>
            ))}
            <Link prefetch={false} href="/tempat-makan" className="tombol-gelap mt-5">
              Cari tempat
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}

export function Logo() {
  return (
    <Link
      prefetch={false}
      href="/"
      aria-label="Foodmo, ke beranda"
      className="font-judul text-[32px] font-semibold leading-[44px] tracking-[-0.008em]"
    >
      foodmo<span className="text-aksen">.</span>
    </Link>
  );
}
