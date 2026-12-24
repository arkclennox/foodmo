/**
 * Visitor reviews. Shared by the public API worker and, for local work, by
 * src/app/api/reviews/route.ts. `env.DB` only needs D1's prepare/bind/first/all/run.
 */
import { sha256Hex } from './auth.js';
import { ApiError } from './handlers.js';

export const REVIEWS_PER_PAGE = 10;
const MAX_PER_DAY = 5;

const rapikan = (v) =>
  String(v ?? '')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, ' ')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

async function findListing(env, slug) {
  const row = await env.DB.prepare(
    `SELECT "id" FROM "Listing" WHERE "slug" = ? AND "status" = 'published' LIMIT 1`,
  )
    .bind(String(slug || ''))
    .first();
  if (!row) throw new ApiError(404, 'NOT_FOUND', 'Tempat tidak ditemukan');
  return row.id;
}

/** Approved reviews of one place, newest first, plus the totals per star. */
export async function listReviews(env, { listing, page }) {
  const listingId = await findListing(env, listing);
  const p = Math.min(Math.max(1, Number.parseInt(page, 10) || 1), 1000);
  const { results: totals } = await env.DB.prepare(
    `SELECT "rating", COUNT(*) AS "n" FROM "Review" WHERE "listingId" = ? AND "status" = 'approved' GROUP BY "rating"`,
  )
    .bind(listingId)
    .all();
  const stars = [0, 0, 0, 0, 0]; // index 0 = one star
  for (const t of totals) stars[Number(t.rating) - 1] = Number(t.n);
  const count = stars.reduce((a, n) => a + n, 0);
  const sum = stars.reduce((a, n, i) => a + n * (i + 1), 0);
  const { results: items } = count
    ? await env.DB.prepare(
        `SELECT "id", "name", "rating", "text", "createdAt" FROM "Review"
         WHERE "listingId" = ? AND "status" = 'approved' ORDER BY "createdAt" DESC, "id" LIMIT ? OFFSET ?`,
      )
        .bind(listingId, REVIEWS_PER_PAGE, (p - 1) * REVIEWS_PER_PAGE)
        .all()
    : { results: [] };
  return {
    count,
    average: count ? Math.round((sum / count) * 10) / 10 : 0,
    stars,
    items: items.map((i) => ({ ...i, rating: Number(i.rating) })),
  };
}

/** Stores a review as "pending"; it stays hidden until approved in /admin/reviews. */
export async function createReview(env, body, ip) {
  // Hidden field that people never see: whoever fills it in is a bot.
  if (body?.website) return { status: 'pending' };

  const name = rapikan(body?.name).replace(/\n/g, ' ');
  const text = rapikan(body?.text);
  const rating = Number(body?.rating);
  if (name.length < 2 || name.length > 60) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Nama harus 2 sampai 60 huruf.');
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Pilih 1 sampai 5 bintang.');
  }
  if (text.length < 10 || text.length > 1000) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Ulasan harus 10 sampai 1.000 huruf.');
  }
  if (/https?:|www\./i.test(`${name} ${text}`)) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Ulasan tidak boleh berisi tautan.');
  }

  const secret = (env.API_KEY_HASH_SECRET || '').trim();
  if (!secret) throw new ApiError(500, 'SERVER_ERROR', 'Ulasan belum bisa dikirim.');
  const listingId = await findListing(env, body?.listing);
  const now = new Date().toISOString();
  // The day is part of the hash, so visitors can't be followed from day to day.
  const ipHash = (await sha256Hex(`${secret}:ulasan:${now.slice(0, 10)}:${ip}`)).slice(0, 32);
  const today = await env.DB.prepare(
    `SELECT COUNT(*) AS "n", SUM("listingId" = ?) AS "here" FROM "Review" WHERE "ipHash" = ?`,
  )
    .bind(listingId, ipHash)
    .first();
  if (Number(today?.here ?? 0) > 0) {
    throw new ApiError(429, 'RATE_LIMITED', 'Kamu sudah mengulas tempat ini hari ini.');
  }
  if (Number(today?.n ?? 0) >= MAX_PER_DAY) {
    throw new ApiError(429, 'RATE_LIMITED', 'Terlalu banyak ulasan hari ini. Coba lagi besok.');
  }

  await env.DB.prepare(
    `INSERT INTO "Review" ("id", "listingId", "name", "rating", "text", "status", "ipHash", "createdAt")
     VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`,
  )
    .bind(`rev_${crypto.randomUUID()}`, listingId, name, rating, text, ipHash, now)
    .run();
  return { status: 'pending' };
}
