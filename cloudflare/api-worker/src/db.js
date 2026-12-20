/**
 * D1-compatible adapter over HTTPS/HTTP to onchain-vps SQLite master DB.
 * When VPS_DB_URL + VPS_DB_SECRET are configured, all Worker DB calls hit
 * onchain-vps (0 D1 quota usage); otherwise falls back to native env.DB (D1).
 */

export function resolveDb(env) {
  const url = (env.VPS_DB_URL || '').trim();
  const secret = (env.VPS_DB_SECRET || '').trim();
  if (!url || !secret) return env.DB;

  async function exec(sql, params, mode) {
    const res = await fetch(url, {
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
