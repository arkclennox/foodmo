/**
 * D1-compatible adapter to the onchain-vps SQLite master DB.
 * Calls go through the DB_BRIDGE binding (Workers VPC over a Cloudflare
 * Tunnel), so the bridge has no public address and traffic is encrypted.
 * Without the binding or VPS_DB_SECRET it falls back to native env.DB (D1).
 */

const BRIDGE_URL = 'http://127.0.0.1:8787/sql';

export function resolveDb(env) {
  const secret = (env.VPS_DB_SECRET || '').trim();
  if (!env.DB_BRIDGE || !secret) return env.DB;

  async function exec(sql, params, mode) {
    const res = await env.DB_BRIDGE.fetch(BRIDGE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Origin-Secret': secret,
      },
      body: JSON.stringify({ sql, params, mode }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      throw new Error(data?.error || `VPS DB error (HTTP ${res.status})`);
    }
    return data;
  }

  return {
    prepare(sql) {
      let params = [];
      const stmt = {
        bind(...args) {
          params = args;
          return stmt;
        },
        async first() {
          const data = await exec(sql, params, 'first');
          return data.result ?? null;
        },
        async all() {
          const data = await exec(sql, params, 'all');
          return { results: data.results || [] };
        },
        async run() {
          const data = await exec(sql, params, 'run');
          return { success: true, meta: data.meta || {} };
        },
      };
      return stmt;
    },
  };
}
