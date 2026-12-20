/**
 * Automatic image ingestion into Cloudflare R2 (`foodmo-images` -> https://img.foodmo.id/...).
 */

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

const EXT_BY_MIME = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/avif': 'avif',
};

function publicBase(env) {
  return (env.R2_PUBLIC_URL || 'https://img.foodmo.id').replace(/\/$/, '');
}

export function isR2Url(url, env) {
  if (!url || typeof url !== 'string') return false;
  return url.startsWith(`${publicBase(env)}/`);
}

function isBlockedHost(hostname) {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return true;
  if (h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80')) return true;
  return false;
}

async function shortHash(bytes) {
  const digest = await crypto.subtle.digest('SHA-1', bytes);
  return Array.from(new Uint8Array(digest).slice(0, 5))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function cleanSlug(s) {
  return (
    String(s || 'img')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'img'
  );
}

export async function putImageBytes(env, bytes, contentType, prefix = 'listings/featured', slug = 'img') {
  if (!env.IMAGES) throw new Error('R2 IMAGES binding not configured');
  if (bytes.byteLength === 0) throw new Error('Empty image');
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new Error('Image exceeds 10MB limit');

  const mime = (contentType || 'image/jpeg').split(';')[0].trim().toLowerCase();
  const ext = EXT_BY_MIME[mime] || 'jpg';
  const hash = await shortHash(bytes);
  const safePrefix = String(prefix || 'listings/featured').replace(/^\/+|\/+$/g, '');
  const key = `${safePrefix}/${cleanSlug(slug)}-${hash}.${ext}`;

  const existing = await env.IMAGES.head(key);
  if (!existing) {
    await env.IMAGES.put(key, bytes, {
      httpMetadata: {
        contentType: mime in EXT_BY_MIME ? mime : 'image/jpeg',
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });
  }
  return {
    key,
    url: `${publicBase(env)}/${key}`,
    bytes: bytes.byteLength,
    contentType: mime,
    deduped: Boolean(existing),
  };
}

export async function ingestImageUrl(env, url, prefix = 'listings/featured', slug = 'img') {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (isR2Url(trimmed, env)) return { url: trimmed, skipped: true };

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid image URL: ${trimmed}`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http/https image URLs are allowed');
  }
  if (isBlockedHost(parsed.hostname)) {
    throw new Error('Blocked private/local image host');
  }

  const res = await fetch(trimmed, {
    redirect: 'follow',
    headers: { 'User-Agent': 'FoodMo-ImageIngest/1.0' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch image (${res.status}): ${trimmed}`);
  }
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (!ct.startsWith('image/')) {
    throw new Error(`URL did not return an image (content-type: ${ct || 'unknown'})`);
  }
  const buf = new Uint8Array(await res.arrayBuffer());
  return putImageBytes(env, buf, ct, prefix, slug);
}

/**
 * Best-effort ingest for listing/article writes: uploads external URL to R2 and
 * returns the permanent img.foodmo.id URL; if fetching fails, keeps original URL.
 */
export async function maybeIngestUrl(env, url, prefix, slug) {
  if (!url || typeof url !== 'string' || !url.trim()) return null;
  if (isR2Url(url.trim(), env)) return url.trim();
  try {
    const r = await ingestImageUrl(env, url, prefix, slug);
    return r?.url || url.trim();
  } catch {
    return url.trim();
  }
}

export async function uploadBase64Image(env, base64, contentType, prefix = 'uploads', slug = 'img') {
  const cleaned = String(base64 || '').replace(/^data:[^;]+;base64,/, '').trim();
  const bin = atob(cleaned);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return putImageBytes(env, bytes, contentType || 'image/jpeg', prefix, slug);
}
