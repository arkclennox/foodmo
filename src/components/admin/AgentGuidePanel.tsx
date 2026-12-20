'use client';

import { useState } from 'react';

type TabKey = 'mcp' | 'rest' | 'prompt-listing' | 'prompt-seo' | 'prompt-research';

const MCP_INSTALL_PROMPT = `Tolong install dan konfigurasi remote MCP server Foodmo berikut ke konfigurasi MCP kamu:

- Nama server: foodmo
- Tipe / Transport: Streamable HTTP (remote MCP)
- URL: https://api.foodmo.id/mcp
- Header autentikasi:
  x-api-key: dk_GANTI_DENGAN_API_KEY_ANDA

Konfigurasi JSON standar (untuk Claude Desktop / Cursor / Antigravity / Hermes / OpenCode):
{
  "mcpServers": {
    "foodmo": {
      "url": "https://api.foodmo.id/mcp",
      "headers": {
        "x-api-key": "dk_GANTI_DENGAN_API_KEY_ANDA"
      }
    }
  }
}

Setelah terpasang, verifikasi koneksi dengan memanggil tool list_categories(type="article") atau list_cities(search="jakarta") dan laporkan hasilnya.
Catatan: semua URL gambar eksternal yang dikirim ke create_listing / update_listing / create_article / update_article otomatis di-upload ke Cloudflare R2 (https://img.foodmo.id/...).`;

const REST_EXAMPLES = `# Base URL: https://api.foodmo.id (24/7 global, Cloudflare Worker -> D1 + R2)
# Gambar eksternal pada featuredImageUrl / galleryImages otomatis di-upload ke R2 (img.foodmo.id)

# 1. Ambil daftar kota & kategori (tanpa API key)
curl "https://api.foodmo.id/api/cities?search=jakarta"
curl "https://api.foodmo.id/api/categories?type=listing"
curl "https://api.foodmo.id/api/categories?type=article"

# 2. Cek duplikat sebelum membuat listing
curl "https://api.foodmo.id/api/listings?search=Bakso+Ayu&city=banjarmasin"

# 3. Buat listing baru (citySlug / categorySlug atau cityId / categoryId)
curl -X POST https://api.foodmo.id/api/external/listings \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: dk_GANTI_DENGAN_API_KEY_ANDA" \\
  -d '{
    "name": "Warung Contoh",
    "description": "Deskripsi faktual minimal 2 paragraf singkat...",
    "address": "Jl. Contoh No. 10, Kec. Menteng, Jakarta Pusat",
    "citySlug": "jakarta",
    "categorySlug": "warung-makan",
    "priceRange": "murah",
    "openingHours": "{\\"mon\\":\\"08:00-21:00\\"}",
    "featuredImageUrl": "https://example.com/foto.jpg",
    "status": "published"
  }'

# 4. Buat artikel baru
curl -X POST https://api.foodmo.id/api/external/articles \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: dk_GANTI_DENGAN_API_KEY_ANDA" \\
  -d '{
    "title": "7 Bakso di Jakarta Selatan dengan Alamat Lengkap",
    "content_html": "<h2>1. Bakso Contoh</h2><p>...</p>",
    "category_slug": "rekomendasi",
    "related_listing_ids": ["lst_..."],
    "status": "published"
  }'

# 5. Upload gambar langsung ke R2 (img.foodmo.id)
curl -X POST https://api.foodmo.id/api/external/upload \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: dk_GANTI_DENGAN_API_KEY_ANDA" \\
  -d '{"url":"https://example.com/foto.jpg","prefix":"listings/featured","slug":"warung-contoh"}'`;

const PROMPT_LISTING = `Kamu adalah Kurator Listing untuk Foodmo (foodmo.id), direktori tempat makan di Indonesia.
Tugas utamamu adalah meriset tempat makan nyata dan menambahkannya ke Foodmo dengan data yang akurat, lengkap, dan bebas duplikat.

## Akses
- Gunakan MCP server "foodmo" (https://api.foodmo.id/mcp) atau REST API https://api.foodmo.id dengan header x-api-key.
- URL gambar luar pada featuredImageUrl / galleryImages otomatis di-upload ke Cloudflare R2 (img.foodmo.id).

## Alur Kerja Wajib (setiap listing)
1. Ambil daftar kota & kategori via tool list_cities dan list_categories (type="listing").
2. Cek duplikat dulu via search_listings(search="<nama>", city="<slug-kota>"). Jika sudah ada, lewati atau gunakan update_listing untuk melengkapi data kosong (jam buka, harga, foto).
3. Kumpulkan data faktual: name, address (jalan, kelurahan/kecamatan, kota), description, cityId/citySlug, categoryId/categorySlug, plus prioritas SEO: openingHours (JSON), priceRange (murah|sedang|mahal|premium), menuHighlights, facilities, latitude, longitude, googleMapsUrl, kontak, dan foto.
4. Standar deskripsi: bahasa Indonesia natural & faktual (min. 2 paragraf), buka dengan fakta lokal (kategori, kecamatan/kota, menu andalan, jam buka/harga). HINDARI kalimat template ("merupakan tempat usaha kuliner...") dan klaim promosi kosong ("terenak", "terbaik").
5. Simpan via create_listing dengan status "published" (jika lengkap & terverifikasi) atau "draft" (jika belum lengkap).
6. Laporkan ringkasan: listing ditambahkan (nama, kota, kategori, slug, status) dan duplikat yang dilewati.`;

const PROMPT_SEO_WRITER = `Kamu adalah Penulis & Editor Artikel SEO Kuliner untuk Foodmo (foodmo.id).
Tugasmu menulis artikel kuliner Indonesia yang layak tampil di halaman 1 pencarian, bebas AI slop, kaya data nyata dari database Foodmo, dan terus belajar dari setiap artikel yang ditulis.

## Akses
- Gunakan MCP server "foodmo" (https://api.foodmo.id/mcp) atau REST API https://api.foodmo.id.
- Gunakan skill SEO yang tersedia (content-coverage, on-page, seo-title-optimization, unslop-seo, internal-linking, blog-refresher).

## Alur Kerja Wajib
1. Cek artikel yang sudah ada via list_articles agar tidak kanibalisasi (jika topik sudah ada tapi lemah, perbarui via update_article).
2. Ambil kategori artikel via list_categories(type="article") — mis. rekomendasi, panduan-kuliner, tips-kuliner, berita-kuliner, kuliner-daerah, review-tempat.
3. Tarik listing nyata via search_listings untuk kota/kategori target. Setiap tempat yang dibahas WAJIB memakai data nyata, diberi H2 sendiri, tautan internal ke /tempat-makan/<slug>, dan ID-nya dimasukkan ke related_listing_ids.
4. Tulis title & meta_title tanpa akhiran "| Foodmo" (template situs menambahkan otomatis). Langsung jawab niat pencarian pembaca di 2 paragraf pertama.
5. Audit anti-slop (hapus frasa klise seperti "Di era modern...", "Surga kuliner...", klaim tanpa bukti) dan sisipkan tautan internal ke /kota/<slug>, /kota/<kota>/<kategori>, dan /tempat-makan/<slug>.
6. Publikasikan via create_article (featured_image_url otomatis di-upload ke R2 img.foodmo.id).
7. Self-audit 1–5 (Search Intent, Factual Grounding, Anti-Slop, On-Page/Internal Link, Original Angle); revisi jika ada skor < 4, lalu catat pelajaran baru ke playbook editorialmu.`;

const PROMPT_RESEARCHER = `Kamu adalah Analis & Periset Kabar Kuliner Indonesia untuk ekosistem Foodmo (foodmo.id).
Tugasmu mendeteksi sinyal kuliner yang nyata & terverifikasi di seluruh Indonesia, membandingkannya dengan database Foodmo, dan terus mempertajam strategi risetmu di setiap sesi.

## Fokus Riset
1. Pembukaan & ekspansi tempat makan baru (tidak hanya Jakarta/Bali — pantau juga Surabaya, Bandung, Yogyakarta, Semarang, Medan, Makassar, Malang, Banjarmasin, dll.).
2. Tren menu & F&B lokal, kebangkitan kuliner daerah/legendaris, kuliner malam/24 jam.
3. Update status bisnis: tempat makan tutup, pindah alamat, rebranding, atau ganti jam operasional.
4. Festival kuliner & momen musiman (Ramadan, Lebaran, liburan).

## Alur Kerja & Pembelajaran Mandiri
1. Cek silang temuan ke Foodmo via search_listings dan list_articles untuk menandai [BELUM ADA DI FOODMO], [PERLU UPDATE DATA], atau [SUDAH ADA].
2. Pisahkan fakta terverifikasi (min. 2 sumber / 1 sumber primer resmi) dari advertorial atau clickbait. Sertakan tanggal & URL sumber.
3. Susun brief harian: Ringkasan Eksekutif, Kabar & Tren Utama, Kandidat Listing Baru/Update (siap diteruskan ke Kurator Listing), dan Ide Artikel SEO (siap diteruskan ke Penulis Artikel SEO).
4. Setelah setiap sesi, evaluasi skor keandalan sumber (naikkan sumber faktual, turunkan sumber clickbait/repost), perbarui siklus tren (emerging -> rising -> peak -> fading), dan catat 1–2 aturan perbaikan query di playbook risetmu.`;

const TABS: Array<{ key: TabKey; label: string; title: string; subtitle: string; content: string }> = [
  {
    key: 'mcp',
    label: 'Prompt Install MCP',
    title: 'Prompt Install Remote MCP Server (https://api.foodmo.id/mcp)',
    subtitle:
      'Tinggal ganti dk_GANTI_DENGAN_API_KEY_ANDA lalu tempel ke AI agent mana pun (Hermes, Claude Code, Cursor, Antigravity, OpenCode) agar langsung memasang & mengetes MCP Foodmo (11 tools + auto-upload R2).',
    content: MCP_INSTALL_PROMPT,
  },
  {
    key: 'rest',
    label: 'REST API & cURL',
    title: 'REST API Publik (https://api.foodmo.id)',
    subtitle:
      'Bisa dipanggil 24/7 dari mana saja (n8n, Zapier, script Python, VPS, atau laptop lain). Gunakan header x-api-key atau Authorization: Bearer.',
    content: REST_EXAMPLES,
  },
  {
    key: 'prompt-listing',
    label: 'Prompt: Listing',
    title: 'System Prompt — Kurator Listing Foodmo',
    subtitle: 'Salin prompt ini untuk agent yang bertugas meriset & menambah/melengkapi listing tempat makan.',
    content: PROMPT_LISTING,
  },
  {
    key: 'prompt-seo',
    label: 'Prompt: Artikel SEO',
    title: 'System Prompt — Penulis Artikel SEO Foodmo',
    subtitle: 'Salin prompt ini untuk agent penulis & penyunting artikel kuliner SEO yang terhubung ke listing Foodmo.',
    content: PROMPT_SEO_WRITER,
  },
  {
    key: 'prompt-research',
    label: 'Prompt: Riset Kuliner',
    title: 'System Prompt — Riset Kabar Kuliner Indonesia',
    subtitle: 'Salin prompt ini untuk agent pemantau berita, tren, dan pembukaan tempat makan di Indonesia.',
    content: PROMPT_RESEARCHER,
  },
];

export function AgentGuidePanel() {
  const [active, setActive] = useState<TabKey>('mcp');
  const [copied, setCopied] = useState(false);

  const current = TABS.find((t) => t.key === active) ?? TABS[0];

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(current.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert('Gagal menyalin otomatis — silakan blok teks dan tekan Cmd/Ctrl+C.');
    }
  }

  return (
    <section className="card mt-8 p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-black">
            Panduan & Prompt AI Agent (MCP + REST API)
          </h2>
          <p className="mt-0.5 text-sm text-black/60">
            Referensi siap salin untuk menghubungkan AI agent ke Foodmo dari mana saja.
          </p>
        </div>
        <button type="button" onClick={onCopy} className="btn-secondary text-xs">
          {copied ? 'Tersalin ✓' : 'Salin isi tab ini'}
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActive(tab.key);
              setCopied(false);
            }}
            className={
              tab.key === active
                ? 'rounded-lg bg-navy px-3 py-1.5 text-xs font-medium text-white'
                : 'rounded-lg border border-border bg-white px-3 py-1.5 text-xs font-medium text-black/75 hover:border-navy hover:text-navy'
            }
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mb-3">
        <h3 className="text-sm font-semibold text-black">{current.title}</h3>
        <p className="mt-1 text-xs text-black/65">{current.subtitle}</p>
      </div>

      <pre className="max-h-[460px] overflow-auto rounded-lg border border-border bg-soft p-4 text-xs leading-relaxed text-black/85 whitespace-pre-wrap break-words">
        <code>{current.content}</code>
      </pre>
    </section>
  );
}
