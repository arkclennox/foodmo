/**
 * Foodmo Public API + Remote MCP Server (Cloudflare Worker -> D1 + R2).
 *
 * Domain: https://api.foodmo.id
 *   - REST API: /api/cities, /api/categories, /api/listings, /api/articles,
 *               /api/reviews (GET approved, POST pending),
 *               /api/external/listings, /api/external/articles, /api/external/upload
 *   - MCP:      POST /mcp (Streamable HTTP JSON-RPC 2.0)
 */
import { authenticateApiKey, canRead, checkStatusAccess } from './auth.js';
import {
  ApiError,
  createArticle,
  createListing,
  getArticle,
  getListing,
  listArticles,
  listCategories,
  listCities,
  searchListings,
  updateArticle,
  updateListing,
  uploadImage,
} from './handlers.js';
import { handleMcpRequest } from './mcp.js';
import { resolveDb } from './db.js';
import { createReview, listReviews } from './reviews.js';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-api-key, Mcp-Session-Id',
};

function ok(data, status = 200) {
  return Response.json({ success: true, data }, { status, headers: CORS_HEADERS });
}

function fail(status, code, message, details = undefined) {
  return Response.json(
    { success: false, error: { code, message, ...(details ? { details } : {}) } },
    { status, headers: CORS_HEADERS },
  );
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Body harus JSON');
  }
}

export default {
  async fetch(request, rawEnv) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const env = { ...rawEnv, DB: resolveDb(rawEnv) };

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method.toUpperCase();

    try {
      // Health & info
      if (method === 'GET' && (path === '/' || path === '/health')) {
        return ok({
          service: 'foodmo-api',
          mcp: 'https://api.foodmo.id/mcp',
          status: 'ok',
        });
      }

      // Remote MCP Server
      if (path === '/mcp') {
        if (method !== 'POST') {
          return fail(405, 'METHOD_NOT_ALLOWED', 'Use POST /mcp with JSON-RPC 2.0 (Streamable HTTP MCP)');
        }
        return handleMcpRequest(request, env, CORS_HEADERS);
      }

      // Public read endpoints
      if (method === 'GET' && path === '/api/cities') {
        return ok(
          await listCities(env, {
            search: url.searchParams.get('search'),
            limit: url.searchParams.get('limit'),
          }),
        );
      }

      if (method === 'GET' && path === '/api/categories') {
        return ok(await listCategories(env, { type: url.searchParams.get('type') }));
      }

      if (method === 'GET' && path === '/api/listings') {
        return ok(
          await searchListings(env, {
            search: url.searchParams.get('search'),
            city: url.searchParams.get('city'),
            category: url.searchParams.get('category'),
            priceRange: url.searchParams.get('priceRange'),
            sort: url.searchParams.get('sort'),
            page: url.searchParams.get('page'),
            limit: url.searchParams.get('limit'),
          }),
        );
      }

      if (method === 'GET' && path.startsWith('/api/listings/')) {
        const slug = decodeURIComponent(path.slice('/api/listings/'.length));
        const listing = await getListing(env, slug);
        if (!(await canRead(request, env, listing))) return fail(404, 'NOT_FOUND', 'Listing tidak ditemukan');
        return ok(listing);
      }

      if (method === 'GET' && path === '/api/articles') {
        const auth = await checkStatusAccess(request, env, url.searchParams.get('status'));
        if (!auth.ok) return fail(auth.status, auth.code, auth.message);
        return ok(
          await listArticles(env, {
            search: url.searchParams.get('search'),
            category: url.searchParams.get('category'),
            status: url.searchParams.get('status') || 'published',
            page: url.searchParams.get('page'),
            limit: url.searchParams.get('limit'),
          }),
        );
      }

      if (method === 'GET' && path.startsWith('/api/articles/')) {
        const slug = decodeURIComponent(path.slice('/api/articles/'.length));
        const article = await getArticle(env, slug);
        if (!(await canRead(request, env, article))) return fail(404, 'NOT_FOUND', 'Artikel tidak ditemukan');
        return ok(article);
      }

      if (method === 'GET' && path === '/api/reviews') {
        const res = ok(
          await listReviews(env, {
            listing: url.searchParams.get('listing'),
            page: url.searchParams.get('page'),
          }),
        );
        res.headers.set('Cache-Control', 'public, max-age=60');
        return res;
      }

      // Public, but nothing shows until it is approved in the admin panel.
      if (method === 'POST' && path === '/api/reviews') {
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        return ok(await createReview(env, await readJson(request), ip), 201);
      }

      // Authenticated write endpoints (x-api-key or Authorization: Bearer)
      if (method === 'POST' && path === '/api/external/listings') {
        const auth = await authenticateApiKey(request, env, 'listings:create');
        if (!auth.ok) return fail(auth.status, auth.code, auth.message);
        return ok(await createListing(env, await readJson(request)), 201);
      }

      if (method === 'PATCH' && path.startsWith('/api/external/listings/')) {
        const auth = await authenticateApiKey(request, env, 'listings:update');
        if (!auth.ok) return fail(auth.status, auth.code, auth.message);
        const idOrSlug = decodeURIComponent(path.slice('/api/external/listings/'.length));
        return ok(await updateListing(env, idOrSlug, await readJson(request)));
      }

      if (method === 'POST' && path === '/api/external/articles') {
        const auth = await authenticateApiKey(request, env, 'articles:create');
        if (!auth.ok) return fail(auth.status, auth.code, auth.message);
        return ok(await createArticle(env, await readJson(request)), 201);
      }

      if (method === 'PATCH' && path.startsWith('/api/external/articles/')) {
        const auth = await authenticateApiKey(request, env, 'articles:update');
        if (!auth.ok) return fail(auth.status, auth.code, auth.message);
        const idOrSlug = decodeURIComponent(path.slice('/api/external/articles/'.length));
        return ok(await updateArticle(env, idOrSlug, await readJson(request)));
      }

      if (method === 'POST' && path === '/api/external/upload') {
        const auth = await authenticateApiKey(request, env, null);
        if (!auth.ok) return fail(auth.status, auth.code, auth.message);
        const canUpload =
          auth.permissions.includes('listings:create') ||
          auth.permissions.includes('listings:update') ||
          auth.permissions.includes('articles:create') ||
          auth.permissions.includes('articles:update');
        if (!canUpload) return fail(403, 'FORBIDDEN', 'Missing write permission for upload');
        return ok(await uploadImage(env, await readJson(request)), 201);
      }

      return fail(404, 'NOT_FOUND', `Route not found: ${method} ${path}`);
    } catch (err) {
      if (err instanceof ApiError) {
        return fail(err.status, err.code, err.message, err.details);
      }
      const msg = err instanceof Error ? err.message : String(err);
      return fail(500, 'SERVER_ERROR', msg);
    }
  },
};
