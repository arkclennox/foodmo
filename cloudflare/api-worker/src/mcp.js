/**
 * Remote MCP Server over Streamable HTTP (JSON-RPC 2.0 at POST /mcp).
 * Compatible with Hermes, Claude Desktop, Cursor, Antigravity, OpenCode, etc.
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

const TOOLS = [
  {
    name: 'list_cities',
    description: 'List Foodmo cities with their IDs, slugs, and provinces (use cityId when creating listings).',
    inputSchema: {
      type: 'object',
      properties: {
        search: { type: 'string', description: 'Optional city name or slug filter' },
        limit: { type: 'integer', description: 'Max rows (default 1000)' },
      },
    },
  },
  {
    name: 'list_categories',
    description: 'List Foodmo categories (type="listing" or "article") with their IDs and slugs.',
    inputSchema: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['listing', 'article'], description: 'Filter by category type' },
      },
    },
  },
  {
    name: 'search_listings',
    description: 'Search Foodmo listings by keyword, city slug, category slug, or priceRange (also use to check duplicates before creating).',
    inputSchema: {
      type: 'object',
      properties: {
        search: { type: 'string' },
        city: { type: 'string', description: 'City slug, e.g. jakarta' },
        category: { type: 'string', description: 'Category slug, e.g. bakso' },
        priceRange: { type: 'string', enum: ['murah', 'sedang', 'mahal', 'premium'] },
        sort: { type: 'string', enum: ['latest', 'rating', 'name', 'featured'] },
        page: { type: 'integer' },
        limit: { type: 'integer' },
      },
    },
  },
  {
    name: 'get_listing',
    description: 'Get full details of a single Foodmo listing by slug or ID.',
    inputSchema: {
      type: 'object',
      required: ['idOrSlug'],
      properties: { idOrSlug: { type: 'string' } },
    },
  },
  {
    name: 'create_listing',
    description: 'Create a new Foodmo listing. External featuredImageUrl and galleryImages are automatically uploaded to Cloudflare R2 (img.foodmo.id). Requires listings:create permission.',
    inputSchema: {
      type: 'object',
      required: ['name', 'description', 'address'],
      properties: {
        name: { type: 'string' },
        slug: { type: 'string' },
        description: { type: 'string' },
        shortDescription: { type: 'string' },
        address: { type: 'string' },
        cityId: { type: 'string' },
        citySlug: { type: 'string' },
        categoryId: { type: 'string' },
        categorySlug: { type: 'string' },
        latitude: { type: 'number' },
        longitude: { type: 'number' },
        phone: { type: 'string' },
        whatsapp: { type: 'string' },
        websiteUrl: { type: 'string' },
        instagramUrl: { type: 'string' },
        shopeeFoodUrl: { type: 'string' },
        tiktokUrl: { type: 'string' },
        googleMapsUrl: { type: 'string' },
        priceRange: { type: 'string', enum: ['murah', 'sedang', 'mahal', 'premium'] },
        openingHours: { type: 'string', description: 'JSON string e.g. {"mon":"09:00-21:00"}' },
        facilities: { type: 'array', items: { type: 'string' } },
        menuHighlights: { type: 'array', items: { type: 'string' } },
        featuredImageUrl: { type: 'string' },
        galleryImages: { type: 'array', items: { type: 'string' } },
        rating: { type: 'number' },
        status: { type: 'string', enum: ['draft', 'published', 'archived'] },
        metaTitle: { type: 'string' },
        metaDescription: { type: 'string' },
      },
    },
  },
  {
    name: 'update_listing',
    description: 'Update an existing Foodmo listing by ID or slug. External image URLs are automatically uploaded to R2. Requires listings:update permission.',
    inputSchema: {
      type: 'object',
      required: ['idOrSlug', 'updates'],
      properties: {
        idOrSlug: { type: 'string' },
        updates: { type: 'object', description: 'Partial listing fields to update' },
      },
    },
  },
  {
    name: 'list_articles',
    description: 'List Foodmo blog articles (filter by search, category slug, or status).',
    inputSchema: {
      type: 'object',
      properties: {
        search: { type: 'string' },
        category: { type: 'string' },
        status: { type: 'string', enum: ['published', 'draft', 'archived'] },
        page: { type: 'integer' },
        limit: { type: 'integer' },
      },
    },
  },
  {
    name: 'get_article',
    description: 'Get full details (including contentHtml) of a Foodmo article by slug or ID.',
    inputSchema: {
      type: 'object',
      required: ['idOrSlug'],
      properties: { idOrSlug: { type: 'string' } },
    },
  },
  {
    name: 'create_article',
    description: 'Create a new Foodmo blog article. External featured_image_url is automatically uploaded to R2 (img.foodmo.id). Requires articles:create permission.',
    inputSchema: {
      type: 'object',
      required: ['title', 'content_html'],
      properties: {
        title: { type: 'string' },
        slug: { type: 'string' },
        excerpt: { type: 'string' },
        content_html: { type: 'string' },
        featured_image_url: { type: 'string' },
        category_slug: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
        related_listing_ids: { type: 'array', items: { type: 'string' } },
        author_name: { type: 'string' },
        status: { type: 'string', enum: ['draft', 'published', 'archived'] },
        meta_title: { type: 'string' },
        meta_description: { type: 'string' },
      },
    },
  },
  {
    name: 'update_article',
    description: 'Update an existing Foodmo article by ID or slug. External featured_image_url is automatically uploaded to R2. Requires articles:update permission.',
    inputSchema: {
      type: 'object',
      required: ['idOrSlug', 'updates'],
      properties: {
        idOrSlug: { type: 'string' },
        updates: { type: 'object', description: 'Partial article fields to update' },
      },
    },
  },
  {
    name: 'upload_image',
    description: 'Upload an image from an external URL or base64 payload to Cloudflare R2 (img.foodmo.id) and return its permanent URL. Requires listings:create or articles:create permission.',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'External http/https image URL to fetch and upload to R2' },
        base64: { type: 'string', description: 'Base64-encoded image bytes' },
        contentType: { type: 'string', description: 'MIME type when using base64, e.g. image/webp' },
        prefix: { type: 'string', description: 'R2 folder prefix (e.g. listings/featured, articles)' },
        slug: { type: 'string', description: 'Filename slug prefix' },
      },
    },
  },
];

function rpcResult(id, result) {
  return { jsonrpc: '2.0', id, result };
}

function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

async function runTool(name, args, request, env) {
  switch (name) {
    case 'list_cities':
      return listCities(env, args);
    case 'list_categories':
      return listCategories(env, args);
    case 'search_listings': {
      const auth = await checkStatusAccess(request, env, args.status);
      if (!auth.ok) throw new ApiError(auth.status, auth.code, auth.message);
      return searchListings(env, args);
    }
    case 'get_listing': {
      const item = await getListing(env, args.idOrSlug);
      if (!(await canRead(request, env, item))) throw new ApiError(404, 'NOT_FOUND', 'Listing tidak ditemukan');
      return item;
    }
    case 'list_articles': {
      const auth = await checkStatusAccess(request, env, args.status);
      if (!auth.ok) throw new ApiError(auth.status, auth.code, auth.message);
      return listArticles(env, args);
    }
    case 'get_article': {
      const item = await getArticle(env, args.idOrSlug);
      if (!(await canRead(request, env, item))) throw new ApiError(404, 'NOT_FOUND', 'Artikel tidak ditemukan');
      return item;
    }
    case 'create_listing': {
      const auth = await authenticateApiKey(request, env, 'listings:create');
      if (!auth.ok) throw new ApiError(auth.status, auth.code, auth.message);
      return createListing(env, args);
    }
    case 'update_listing': {
      const auth = await authenticateApiKey(request, env, 'listings:update');
      if (!auth.ok) throw new ApiError(auth.status, auth.code, auth.message);
      return updateListing(env, args.idOrSlug, args.updates);
    }
    case 'create_article': {
      const auth = await authenticateApiKey(request, env, 'articles:create');
      if (!auth.ok) throw new ApiError(auth.status, auth.code, auth.message);
      return createArticle(env, args);
    }
    case 'update_article': {
      const auth = await authenticateApiKey(request, env, 'articles:update');
      if (!auth.ok) throw new ApiError(auth.status, auth.code, auth.message);
      return updateArticle(env, args.idOrSlug, args.updates);
    }
    case 'upload_image': {
      const auth = await authenticateApiKey(request, env, null);
      if (!auth.ok) throw new ApiError(auth.status, auth.code, auth.message);
      const canUpload =
        auth.permissions.includes('listings:create') ||
        auth.permissions.includes('listings:update') ||
        auth.permissions.includes('articles:create') ||
        auth.permissions.includes('articles:update');
      if (!canUpload) throw new ApiError(403, 'FORBIDDEN', 'Missing write permission for upload_image');
      return uploadImage(env, args);
    }
    default:
      throw new ApiError(404, 'UNKNOWN_TOOL', `Unknown MCP tool: ${name}`);
  }
}

export async function handleMcpRequest(request, env, corsHeaders) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json(rpcError(null, -32700, 'Parse error: invalid JSON'), {
      status: 400,
      headers: corsHeaders,
    });
  }

  const { id = null, method, params = {} } = body || {};

  if (method === 'notifications/initialized') {
    return new Response(null, { status: 202, headers: corsHeaders });
  }

  if (method === 'ping') {
    return Response.json(rpcResult(id, {}), { headers: corsHeaders });
  }

  if (method === 'initialize') {
    return Response.json(
      rpcResult(id, {
        protocolVersion: '2025-03-26',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'foodmo-mcp', version: '1.0.0' },
      }),
      { headers: corsHeaders },
    );
  }

  if (method === 'tools/list') {
    return Response.json(rpcResult(id, { tools: TOOLS }), { headers: corsHeaders });
  }

  if (method === 'tools/call') {
    const toolName = params?.name;
    const toolArgs = params?.arguments || {};
    try {
      const data = await runTool(toolName, toolArgs, request, env);
      return Response.json(
        rpcResult(id, {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
          isError: false,
        }),
        { headers: corsHeaders },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return Response.json(
        rpcResult(id, {
          content: [{ type: 'text', text: JSON.stringify({ error: msg, code: err?.code || 'ERROR' }) }],
          isError: true,
        }),
        { headers: corsHeaders },
      );
    }
  }

  return Response.json(rpcError(id, -32601, `Method not found: ${method}`), {
    status: 404,
    headers: corsHeaders,
  });
}
