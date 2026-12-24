/**
 * Shared D1 + R2 business logic for both REST API (/api/*) and MCP tools (/mcp).
 */
import { currentCategorySlug } from './categories.js';
import { ingestImageUrl, maybeIngestUrl, uploadBase64Image } from './r2.js';

export class ApiError extends Error {
  constructor(status, code, message, details = undefined) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function newId(prefix) {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${prefix}_${hex}`;
}

function parseJsonArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
}

function hydrateListing(row) {
  if (!row) return null;
  return {
    ...row,
    isFeatured: Boolean(row.isFeatured),
    facilitiesList: parseJsonArray(row.facilities),
    menuHighlightsList: parseJsonArray(row.menuHighlights),
    galleryImagesList: parseJsonArray(row.galleryImages),
    category: row.categorySlug ? { id: row.categoryId, name: row.categoryName, slug: row.categorySlug } : null,
    city: row.citySlug ? { id: row.cityId, name: row.cityName, slug: row.citySlug, province: row.cityProvince } : null,
  };
}

function hydrateArticle(row) {
  if (!row) return null;
  return {
    ...row,
    tagsList: parseJsonArray(row.tags),
    relatedListingIdsList: parseJsonArray(row.relatedListingIds),
    category: row.categorySlug ? { id: row.categoryId, name: row.categoryName, slug: row.categorySlug } : null,
  };
}

const CANONICAL_CITY_SLUG_ALIASES = {
  'kota-jakarta-selatan': 'jakarta-selatan',
  'kota-jakarta-utara': 'jakarta-utara',
  'kota-jakarta-barat': 'jakarta',
  'kota-jakarta-pusat': 'jakarta',
  'kota-jakarta-timur': 'jakarta',
  'kota-surakarta': 'solo',
  surakarta: 'solo',
  'kabupaten-sukoharjo': 'solo',
  'kabupaten-sleman': 'yogyakarta',
  'kota-yogyakarta': 'yogyakarta',
  'kabupaten-bantul': 'yogyakarta',
  'kabupaten-badung': 'bali',
  'kota-denpasar': 'bali',
  'kabupaten-gianyar': 'bali',
  'kota-bandung': 'bandung',
  'kota-surabaya': 'surabaya',
  'kota-semarang': 'semarang',
  'kota-malang': 'malang',
  'kota-medan': 'medan',
  'kota-bekasi': 'bekasi',
  'kota-depok': 'depok',
  'kota-tangerang': 'tangerang',
  'kota-batu': 'batu',
  'kota-blitar': 'blitar',
  'kota-kediri': 'kediri',
  'kota-magelang': 'magelang',
  'kota-pasuruan': 'pasuruan',
  'kota-probolinggo': 'probolinggo',
  'kota-banjarmasin': 'banjarmasin',
  'kota-sukabumi': 'sukabumi',
  'kabupaten-sidoarjo': 'sidoarjo',
  'kabupaten-gresik': 'gresik',
  'kabupaten-jember': 'jember',
  'kabupaten-banyuwangi': 'banyuwangi',
  'kabupaten-lamongan': 'lamongan',
  'kabupaten-lumajang': 'lumajang',
  'kabupaten-situbondo': 'situbondo',
  'kabupaten-bondowoso': 'bondowoso',
  'kabupaten-kulon-progo': 'kulon-progo',
};

async function resolveCanonicalCityId(env, { cityId, citySlug } = {}) {
  let row = null;
  if (cityId) {
    row = await env.DB.prepare('SELECT id, slug FROM "City" WHERE id = ? LIMIT 1').bind(cityId).first();
  } else if (citySlug) {
    const cleanSlug = String(citySlug).trim().toLowerCase();
    const mappedSlug =
      CANONICAL_CITY_SLUG_ALIASES[cleanSlug] ||
      (/^(kota|kabupaten)-/.test(cleanSlug) ? cleanSlug.replace(/^(kota|kabupaten)-/, '') : cleanSlug);
    row =
      (await env.DB.prepare('SELECT id, slug FROM "City" WHERE slug = ? LIMIT 1').bind(mappedSlug).first()) ||
      (mappedSlug !== cleanSlug
        ? await env.DB.prepare('SELECT id, slug FROM "City" WHERE slug = ? LIMIT 1').bind(cleanSlug).first()
        : null);
  }
  if (!row) {
    // A mistyped city must not silently leave the listing without one.
    if (cityId || citySlug) {
      throw new ApiError(422, 'VALIDATION_ERROR', `Kota "${cityId || citySlug}" tidak ditemukan. Lihat daftar di /api/cities`);
    }
    return null;
  }

  const targetSlug =
    CANONICAL_CITY_SLUG_ALIASES[row.slug] ||
    (/^(kota|kabupaten)-/.test(row.slug) ? row.slug.replace(/^(kota|kabupaten)-/, '') : null);
  if (!targetSlug || targetSlug === row.slug) return row.id;

  const canonical = await env.DB.prepare('SELECT id FROM "City" WHERE slug = ? LIMIT 1')
    .bind(targetSlug)
    .first();
  return canonical ? canonical.id : row.id;
}

async function resolveListingCategoryId(env, { categoryId, categorySlug } = {}) {
  if (!categoryId && !categorySlug) return null;
  const row = categoryId
    ? await env.DB.prepare('SELECT id FROM "Category" WHERE id = ? LIMIT 1').bind(categoryId).first()
    : await env.DB.prepare('SELECT id FROM "Category" WHERE slug = ? LIMIT 1')
        .bind(currentCategorySlug(String(categorySlug).trim().toLowerCase()))
        .first();
  if (!row) {
    throw new ApiError(
      422,
      'VALIDATION_ERROR',
      `Kategori "${categoryId || categorySlug}" tidak ditemukan. Lihat daftar di /api/categories`,
    );
  }
  return row.id;
}

export async function listCities(env, { search, limit } = {}) {
  const lim = Math.min(Math.max(Number(limit) || 1000, 1), 1000);
  if (search && search.trim()) {
    const q = `%${search.trim().toLowerCase()}%`;
    const res = await env.DB.prepare(
      'SELECT id, name, slug, province FROM "City" WHERE LOWER(name) LIKE ? OR LOWER(slug) LIKE ? ORDER BY name ASC LIMIT ?',
    )
      .bind(q, q, lim)
      .all();
    return res.results || [];
  }
  const res = await env.DB.prepare('SELECT id, name, slug, province FROM "City" ORDER BY name ASC LIMIT ?')
    .bind(lim)
    .all();
  return res.results || [];
}

export async function listCategories(env, { type } = {}) {
  if (type === 'article' || type === 'listing') {
    const res = await env.DB.prepare(
      'SELECT id, name, slug, type, description FROM "Category" WHERE type = ? ORDER BY name ASC',
    )
      .bind(type)
      .all();
    return res.results || [];
  }
  const res = await env.DB.prepare(
    'SELECT id, name, slug, type, description FROM "Category" ORDER BY name ASC',
  ).all();
  return res.results || [];
}

export async function searchListings(env, opts = {}) {
  const page = Math.max(Number(opts.page) || 1, 1);
  const limit = Math.min(Math.max(Number(opts.limit) || 12, 1), 50);
  const offset = (page - 1) * limit;

  const where = ['l.status = ?'];
  const binds = [opts.status || 'published'];

  if (opts.city) {
    where.push('c.slug = ?');
    binds.push(opts.city.trim());
  }
  if (opts.category) {
    where.push('cat.slug = ?');
    binds.push(currentCategorySlug(opts.category.trim()));
  }
  if (opts.priceRange) {
    where.push('l.priceRange = ?');
    binds.push(opts.priceRange.trim());
  }
  if (opts.search && opts.search.trim()) {
    const q = `%${opts.search.trim().toLowerCase()}%`;
    where.push('(LOWER(l.name) LIKE ? OR LOWER(l.address) LIKE ?)');
    binds.push(q, q);
  }

  let orderBy = 'l.createdAt DESC';
  if (opts.sort === 'rating') orderBy = 'l.rating DESC, l.createdAt DESC';
  else if (opts.sort === 'name') orderBy = 'l.name ASC';
  else if (opts.sort === 'featured') orderBy = 'l.isFeatured DESC, l.rating DESC';

  const whereSql = where.join(' AND ');
  const fromSql = `FROM "Listing" l LEFT JOIN "City" c ON c.id = l.cityId LEFT JOIN "Category" cat ON cat.id = l.categoryId WHERE ${whereSql}`;

  const [countRow, rowsRes] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total ${fromSql}`).bind(...binds).first(),
    env.DB.prepare(
      `SELECT l.*, c.name AS cityName, c.slug AS citySlug, c.province AS cityProvince, cat.name AS categoryName, cat.slug AS categorySlug ${fromSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    )
      .bind(...binds, limit, offset)
      .all(),
  ]);

  const total = Number(countRow?.total || 0);
  return {
    items: (rowsRes.results || []).map(hydrateListing),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getListing(env, idOrSlug) {
  const row = await env.DB.prepare(
    `SELECT l.*, c.name AS cityName, c.slug AS citySlug, c.province AS cityProvince, cat.name AS categoryName, cat.slug AS categorySlug
     FROM "Listing" l
     LEFT JOIN "City" c ON c.id = l.cityId
     LEFT JOIN "Category" cat ON cat.id = l.categoryId
     WHERE l.slug = ? OR l.id = ? LIMIT 1`,
  )
    .bind(idOrSlug, idOrSlug)
    .first();
  if (!row) throw new ApiError(404, 'NOT_FOUND', 'Listing tidak ditemukan');
  return hydrateListing(row);
}

export async function createListing(env, input) {
  if (!input || typeof input !== 'object') throw new ApiError(422, 'VALIDATION_ERROR', 'Body harus JSON object');
  const name = String(input.name || '').trim();
  const description = String(input.description || '').trim();
  const address = String(input.address || '').trim();
  if (!name || !description || !address) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Field wajib: name, description, address');
  }

  const slug = String(input.slug || '').trim() || slugify(name);
  const dupSlug = await env.DB.prepare('SELECT id FROM "Listing" WHERE slug = ? LIMIT 1').bind(slug).first();
  if (dupSlug) throw new ApiError(409, 'CONFLICT', `Slug "${slug}" sudah dipakai`);

  // Resolve & normalize cityId / citySlug to canonical active city (prevents BPS kota-/kabupaten- splits)
  const cityId = await resolveCanonicalCityId(env, {
    cityId: input.cityId || null,
    citySlug: input.citySlug || null,
  });
  const categoryId = await resolveListingCategoryId(env, input);

  // Case-insensitive duplicate check in same city
  const dupName = cityId
    ? await env.DB.prepare('SELECT id FROM "Listing" WHERE LOWER(name) = LOWER(?) AND cityId = ? LIMIT 1')
        .bind(name, cityId)
        .first()
    : await env.DB.prepare('SELECT id FROM "Listing" WHERE LOWER(name) = LOWER(?) AND cityId IS NULL LIMIT 1')
        .bind(name)
        .first();
  if (dupName) {
    throw new ApiError(409, 'CONFLICT', `Listing dengan nama "${name}" di kota tersebut sudah terdaftar`);
  }

  // Auto-upload images to R2 (`foodmo-images` -> https://img.foodmo.id/...)
  const featuredImageUrl = await maybeIngestUrl(env, input.featuredImageUrl, 'listings/featured', slug);
  const rawGallery = Array.isArray(input.galleryImages) ? input.galleryImages : [];
  const galleryImages = [];
  for (const gUrl of rawGallery) {
    const ingested = await maybeIngestUrl(env, gUrl, 'listings/gallery', slug);
    if (ingested) galleryImages.push(ingested);
  }

  const id = newId('lst');
  const now = new Date().toISOString();
  const status = ['draft', 'published', 'archived'].includes(input.status) ? input.status : 'draft';
  const openingHours =
    typeof input.openingHours === 'object' && input.openingHours !== null
      ? JSON.stringify(input.openingHours)
      : input.openingHours ?? null;

  await env.DB.prepare(
    `INSERT INTO "Listing" (
      id, name, slug, description, shortDescription, categoryId, cityId, address,
      latitude, longitude, phone, whatsapp, websiteUrl, instagramUrl, shopeeFoodUrl,
      tiktokUrl, googleMapsUrl, priceRange, openingHours, facilities, menuHighlights,
      featuredImageUrl, galleryImages, rating, status, isFeatured, metaTitle, metaDescription,
      createdAt, updatedAt
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  )
    .bind(
      id,
      name,
      slug,
      description,
      input.shortDescription ?? null,
      categoryId,
      cityId,
      address,
      input.latitude != null ? Number(input.latitude) : null,
      input.longitude != null ? Number(input.longitude) : null,
      input.phone ?? null,
      input.whatsapp ?? null,
      input.websiteUrl ?? null,
      input.instagramUrl ?? null,
      input.shopeeFoodUrl ?? null,
      input.tiktokUrl ?? null,
      input.googleMapsUrl ?? null,
      input.priceRange ?? null,
      openingHours,
      JSON.stringify(Array.isArray(input.facilities) ? input.facilities : []),
      JSON.stringify(Array.isArray(input.menuHighlights) ? input.menuHighlights : []),
      featuredImageUrl,
      JSON.stringify(galleryImages),
      input.rating != null ? Number(input.rating) : 0,
      status,
      input.isFeatured ? 1 : 0,
      input.metaTitle ?? null,
      input.metaDescription ?? null,
      now,
      now,
    )
    .run();

  return getListing(env, id);
}

export async function updateListing(env, idOrSlug, input) {
  if (!input || typeof input !== 'object') throw new ApiError(422, 'VALIDATION_ERROR', 'Body harus JSON object');
  const existing = await env.DB.prepare('SELECT * FROM "Listing" WHERE id = ? OR slug = ? LIMIT 1')
    .bind(idOrSlug, idOrSlug)
    .first();
  if (!existing) throw new ApiError(404, 'NOT_FOUND', 'Listing tidak ditemukan');

  const updates = {};
  const scalarFields = [
    'name', 'description', 'shortDescription', 'categoryId', 'cityId', 'address',
    'phone', 'whatsapp', 'websiteUrl', 'instagramUrl', 'shopeeFoodUrl', 'tiktokUrl',
    'googleMapsUrl', 'priceRange', 'status', 'metaTitle', 'metaDescription',
  ];
  for (const f of scalarFields) {
    if (input[f] !== undefined) updates[f] = input[f];
  }
  if (input.cityId !== undefined || input.citySlug !== undefined) {
    updates.cityId = await resolveCanonicalCityId(env, {
      cityId: input.cityId ?? null,
      citySlug: input.citySlug ?? null,
    });
  }
  if (input.categoryId !== undefined || input.categorySlug !== undefined) {
    updates.categoryId = await resolveListingCategoryId(env, input);
  }
  if (input.latitude !== undefined) updates.latitude = input.latitude != null ? Number(input.latitude) : null;
  if (input.longitude !== undefined) updates.longitude = input.longitude != null ? Number(input.longitude) : null;
  if (input.rating !== undefined) updates.rating = Number(input.rating) || 0;
  if (input.isFeatured !== undefined) updates.isFeatured = input.isFeatured ? 1 : 0;
  if (input.openingHours !== undefined) {
    updates.openingHours =
      typeof input.openingHours === 'object' && input.openingHours !== null
        ? JSON.stringify(input.openingHours)
        : input.openingHours;
  }
  if (input.facilities !== undefined) {
    updates.facilities = JSON.stringify(Array.isArray(input.facilities) ? input.facilities : []);
  }
  if (input.menuHighlights !== undefined) {
    updates.menuHighlights = JSON.stringify(Array.isArray(input.menuHighlights) ? input.menuHighlights : []);
  }

  let newSlug = existing.slug;
  if (input.slug !== undefined && input.slug !== null) {
    newSlug = String(input.slug).trim() || slugify(input.name || existing.name);
    if (newSlug !== existing.slug) {
      const conflict = await env.DB.prepare('SELECT id FROM "Listing" WHERE slug = ? LIMIT 1').bind(newSlug).first();
      if (conflict) throw new ApiError(409, 'CONFLICT', `Slug "${newSlug}" sudah dipakai`);
      updates.slug = newSlug;
    }
  }

  if (input.featuredImageUrl !== undefined) {
    updates.featuredImageUrl = await maybeIngestUrl(env, input.featuredImageUrl, 'listings/featured', newSlug);
  }
  if (input.galleryImages !== undefined) {
    const rawGal = Array.isArray(input.galleryImages) ? input.galleryImages : [];
    const gal = [];
    for (const gUrl of rawGal) {
      const ingested = await maybeIngestUrl(env, gUrl, 'listings/gallery', newSlug);
      if (ingested) gal.push(ingested);
    }
    updates.galleryImages = JSON.stringify(gal);
  }

  updates.updatedAt = new Date().toISOString();
  const keys = Object.keys(updates);
  const setSql = keys.map((k) => `"${k}" = ?`).join(', ');
  await env.DB.prepare(`UPDATE "Listing" SET ${setSql} WHERE id = ?`)
    .bind(...keys.map((k) => updates[k]), existing.id)
    .run();

  return getListing(env, existing.id);
}

export async function listArticles(env, opts = {}) {
  const page = Math.max(Number(opts.page) || 1, 1);
  const limit = Math.min(Math.max(Number(opts.limit) || 12, 1), 50);
  const offset = (page - 1) * limit;

  const where = ['a.status = ?'];
  const binds = [opts.status || 'published'];
  if (opts.category) {
    where.push('cat.slug = ?');
    binds.push(opts.category.trim());
  }
  if (opts.search && opts.search.trim()) {
    const q = `%${opts.search.trim().toLowerCase()}%`;
    where.push('(LOWER(a.title) LIKE ? OR LOWER(COALESCE(a.excerpt, "")) LIKE ?)');
    binds.push(q, q);
  }

  const fromSql = `FROM "Article" a LEFT JOIN "Category" cat ON cat.id = a.categoryId WHERE ${where.join(' AND ')}`;
  const [countRow, rowsRes] = await Promise.all([
    env.DB.prepare(`SELECT COUNT(*) AS total ${fromSql}`).bind(...binds).first(),
    env.DB.prepare(
      `SELECT a.id, a.title, a.slug, a.excerpt, a.featuredImageUrl, a.categoryId, a.tags, a.authorName, a.status, a.publishedAt, a.createdAt, a.updatedAt, cat.name AS categoryName, cat.slug AS categorySlug ${fromSql} ORDER BY COALESCE(a.publishedAt, a.createdAt) DESC LIMIT ? OFFSET ?`,
    )
      .bind(...binds, limit, offset)
      .all(),
  ]);

  const total = Number(countRow?.total || 0);
  return {
    items: (rowsRes.results || []).map(hydrateArticle),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getArticle(env, idOrSlug) {
  const row = await env.DB.prepare(
    `SELECT a.*, cat.name AS categoryName, cat.slug AS categorySlug
     FROM "Article" a
     LEFT JOIN "Category" cat ON cat.id = a.categoryId
     WHERE a.slug = ? OR a.id = ? LIMIT 1`,
  )
    .bind(idOrSlug, idOrSlug)
    .first();
  if (!row) throw new ApiError(404, 'NOT_FOUND', 'Artikel tidak ditemukan');
  return hydrateArticle(row);
}

export async function createArticle(env, input) {
  if (!input || typeof input !== 'object') throw new ApiError(422, 'VALIDATION_ERROR', 'Body harus JSON object');
  const title = String(input.title || '').trim();
  const contentHtml = String(input.content_html ?? input.contentHtml ?? '').trim();
  if (!title || !contentHtml) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Field wajib: title, content_html');
  }

  const slug = String(input.slug || '').trim() || slugify(title);
  const dup = await env.DB.prepare('SELECT id FROM "Article" WHERE slug = ? LIMIT 1').bind(slug).first();
  if (dup) throw new ApiError(409, 'CONFLICT', `Slug "${slug}" sudah dipakai`);

  let categoryId = input.categoryId ?? null;
  const catSlug = input.category_slug ?? input.categorySlug;
  if (!categoryId && catSlug) {
    const cat = await env.DB.prepare('SELECT id FROM "Category" WHERE slug = ? LIMIT 1').bind(catSlug).first();
    if (!cat) throw new ApiError(422, 'VALIDATION_ERROR', `Kategori "${catSlug}" tidak ditemukan`);
    categoryId = cat.id;
  }

  const rawImg = input.featured_image_url ?? input.featuredImageUrl ?? null;
  const featuredImageUrl = await maybeIngestUrl(env, rawImg, 'articles', slug);

  const id = newId('art');
  const now = new Date().toISOString();
  const status = ['draft', 'published', 'archived'].includes(input.status) ? input.status : 'draft';
  const publishedAt = input.published_at ?? input.publishedAt ?? (status === 'published' ? now : null);
  const tags = Array.isArray(input.tags) ? input.tags : [];
  const relatedIds = Array.isArray(input.related_listing_ids ?? input.relatedListingIds)
    ? (input.related_listing_ids ?? input.relatedListingIds)
    : [];

  await env.DB.prepare(
    `INSERT INTO "Article" (
      id, title, slug, excerpt, contentHtml, contentMarkdown, featuredImageUrl,
      categoryId, tags, relatedListingIds, authorName, status, publishedAt,
      metaTitle, metaDescription, createdAt, updatedAt
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  )
    .bind(
      id,
      title,
      slug,
      input.excerpt ?? null,
      contentHtml,
      input.content_markdown ?? input.contentMarkdown ?? null,
      featuredImageUrl,
      categoryId,
      JSON.stringify(tags),
      JSON.stringify(relatedIds),
      input.author_name ?? input.authorName ?? null,
      status,
      publishedAt,
      input.meta_title ?? input.metaTitle ?? null,
      input.meta_description ?? input.metaDescription ?? null,
      now,
      now,
    )
    .run();

  return getArticle(env, id);
}

export async function updateArticle(env, idOrSlug, input) {
  if (!input || typeof input !== 'object') throw new ApiError(422, 'VALIDATION_ERROR', 'Body harus JSON object');
  const existing = await env.DB.prepare('SELECT * FROM "Article" WHERE id = ? OR slug = ? LIMIT 1')
    .bind(idOrSlug, idOrSlug)
    .first();
  if (!existing) throw new ApiError(404, 'NOT_FOUND', 'Artikel tidak ditemukan');

  const updates = {};
  if (input.title !== undefined) updates.title = input.title;
  if (input.excerpt !== undefined) updates.excerpt = input.excerpt;
  if (input.content_html !== undefined || input.contentHtml !== undefined) {
    updates.contentHtml = input.content_html ?? input.contentHtml;
  }
  if (input.content_markdown !== undefined || input.contentMarkdown !== undefined) {
    updates.contentMarkdown = input.content_markdown ?? input.contentMarkdown;
  }
  if (input.author_name !== undefined || input.authorName !== undefined) {
    updates.authorName = input.author_name ?? input.authorName;
  }
  if (input.meta_title !== undefined || input.metaTitle !== undefined) {
    updates.metaTitle = input.meta_title ?? input.metaTitle;
  }
  if (input.meta_description !== undefined || input.metaDescription !== undefined) {
    updates.metaDescription = input.meta_description ?? input.metaDescription;
  }
  if (input.status !== undefined) updates.status = input.status;
  if (input.published_at !== undefined || input.publishedAt !== undefined) {
    updates.publishedAt = input.published_at ?? input.publishedAt;
  } else if (input.status === 'published' && !existing.publishedAt) {
    updates.publishedAt = new Date().toISOString();
  }
  if (input.tags !== undefined) updates.tags = JSON.stringify(Array.isArray(input.tags) ? input.tags : []);
  if (input.related_listing_ids !== undefined || input.relatedListingIds !== undefined) {
    const r = input.related_listing_ids ?? input.relatedListingIds;
    updates.relatedListingIds = JSON.stringify(Array.isArray(r) ? r : []);
  }
  const catSlug = input.category_slug ?? input.categorySlug;
  if (catSlug !== undefined) {
    if (!catSlug) {
      updates.categoryId = null;
    } else {
      const cat = await env.DB.prepare('SELECT id FROM "Category" WHERE slug = ? LIMIT 1').bind(catSlug).first();
      if (!cat) throw new ApiError(422, 'VALIDATION_ERROR', `Kategori "${catSlug}" tidak ditemukan`);
      updates.categoryId = cat.id;
    }
  } else if (input.categoryId !== undefined) {
    updates.categoryId = input.categoryId;
  }

  let newSlug = existing.slug;
  if (input.slug !== undefined && input.slug !== null) {
    newSlug = String(input.slug).trim() || slugify(input.title || existing.title);
    if (newSlug !== existing.slug) {
      const conflict = await env.DB.prepare('SELECT id FROM "Article" WHERE slug = ? LIMIT 1').bind(newSlug).first();
      if (conflict) throw new ApiError(409, 'CONFLICT', `Slug "${newSlug}" sudah dipakai`);
      updates.slug = newSlug;
    }
  }

  if (input.featured_image_url !== undefined || input.featuredImageUrl !== undefined) {
    const rawImg = input.featured_image_url ?? input.featuredImageUrl;
    updates.featuredImageUrl = await maybeIngestUrl(env, rawImg, 'articles', newSlug);
  }

  updates.updatedAt = new Date().toISOString();
  const keys = Object.keys(updates);
  const setSql = keys.map((k) => `"${k}" = ?`).join(', ');
  await env.DB.prepare(`UPDATE "Article" SET ${setSql} WHERE id = ?`)
    .bind(...keys.map((k) => updates[k]), existing.id)
    .run();

  return getArticle(env, existing.id);
}

export async function uploadImage(env, input) {
  if (!input || typeof input !== 'object') throw new ApiError(422, 'VALIDATION_ERROR', 'Body harus JSON object');
  const prefix = input.prefix || 'uploads';
  const slug = input.slug || 'img';
  if (input.url) {
    return ingestImageUrl(env, input.url, prefix, slug);
  }
  if (input.base64) {
    return uploadBase64Image(env, input.base64, input.contentType || 'image/jpeg', prefix, slug);
  }
  throw new ApiError(422, 'VALIDATION_ERROR', 'Sertakan `url` atau `base64`');
}
