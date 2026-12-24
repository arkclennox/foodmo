'use client';

import { useSyncExternalStore } from 'react';

const KEY = 'foodmo:tersimpan';
const KOSONG: string[] = [];
const pendengar = new Set<() => void>();
let mentah: string | null = null;
let daftar = KOSONG;

/** Slugs saved on this device, newest first. Returns the same array until it changes. */
function baca(): string[] {
  let isi: string | null = null;
  try {
    isi = localStorage.getItem(KEY);
  } catch {
    return daftar; // storage can be blocked; saves then last until the page closes
  }
  if (isi !== mentah) {
    mentah = isi;
    try {
      const p: unknown = JSON.parse(isi ?? '[]');
      daftar = Array.isArray(p) ? p.filter((s): s is string => typeof s === 'string') : KOSONG;
    } catch {
      daftar = KOSONG;
    }
  }
  return daftar;
}

function langganan(f: () => void) {
  pendengar.add(f);
  window.addEventListener('storage', f);
  return () => {
    pendengar.delete(f);
    window.removeEventListener('storage', f);
  };
}

export function gantiSimpan(slug: string) {
  const kini = baca();
  const baru = kini.includes(slug) ? kini.filter((s) => s !== slug) : [slug, ...kini];
  try {
    const isi = JSON.stringify(baru);
    localStorage.setItem(KEY, isi);
    mentah = isi;
  } catch {
    // see baca()
  }
  daftar = baru;
  pendengar.forEach((f) => f());
}

export const useTersimpan = () => useSyncExternalStore(langganan, baca, () => KOSONG);
