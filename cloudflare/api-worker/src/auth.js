/**
 * API key authentication matching src/lib/api-key.ts (SHA-256 of `${secret}:${raw}`).
 * Accepts either `x-api-key: dk_...` or `Authorization: Bearer dk_...`.
 */

export function extractApiKey(request) {
  const direct = request.headers.get('x-api-key');
  if (direct) return direct.trim();
  const auth = request.headers.get('authorization') || '';
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

export async function sha256Hex(text) {
  const buf = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function authenticateApiKey(request, env, requiredPermission) {
  const raw = extractApiKey(request);
  if (!raw) {
    return { ok: false, status: 401, code: 'UNAUTHORIZED', message: 'Missing x-api-key (or Authorization: Bearer) header' };
  }
  const secret = (env.API_KEY_HASH_SECRET || '').trim();
  if (!secret) {
    return { ok: false, status: 500, code: 'SERVER_ERROR', message: 'API_KEY_HASH_SECRET not configured on Worker' };
  }

  const keyHash = await sha256Hex(`${secret}:${raw}`);
  const record = await env.DB.prepare(
    'SELECT id, permissions, status FROM "ApiKey" WHERE "keyHash" = ? LIMIT 1',
  )
    .bind(keyHash)
    .first();

  if (!record || record.status !== 'active') {
    return { ok: false, status: 401, code: 'UNAUTHORIZED', message: 'Invalid or revoked API key' };
  }

  let permissions = [];
  try {
    const parsed = JSON.parse(record.permissions || '[]');
    if (Array.isArray(parsed)) permissions = parsed;
  } catch {
    permissions = [];
  }

  if (requiredPermission && !permissions.includes(requiredPermission)) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN',
      message: `Missing permission: ${requiredPermission}`,
    };
  }

  // Best-effort update lastUsedAt
  try {
    await env.DB.prepare('UPDATE "ApiKey" SET "lastUsedAt" = ? WHERE "id" = ?')
      .bind(new Date().toISOString(), record.id)
      .run();
  } catch {
    // Ignore non-critical timestamp update errors
  }

  return { ok: true, apiKeyId: record.id, permissions };
}

/** Drafts and archived items are only for callers with an active API key. */
export async function checkStatusAccess(request, env, status) {
  if (!status || status === 'published') return { ok: true };
  return authenticateApiKey(request, env, null);
}

/** Whether this caller may read a listing or article. Published ones are public. */
export async function canRead(request, env, item) {
  return (await checkStatusAccess(request, env, item.status || 'draft')).ok;
}
