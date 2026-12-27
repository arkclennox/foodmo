#!/usr/bin/env node
/**
 * Minimal authenticated HTTP bridge for SQLite master DB on onchain-vps.
 * Implements the exact D1 prepare().bind().first()/all()/run() contract so
 * the Cloudflare Worker (https://api.foodmo.id) reads & writes directly to
 * onchain-vps SQLite (zero D1 quota limits), while daily one-way sync mirrors
 * onchain-vps -> Cloudflare D1.
 *
 * Requires Node.js 22.5+ (built-in node:sqlite, zero external dependencies).
 */
import http from 'node:http';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

// Only reachable from this machine. The Worker comes in through the Cloudflare Tunnel.
const HOST = process.env.BRIDGE_HOST || '127.0.0.1';
const PORT = Number(process.env.BRIDGE_PORT || 8787);
const DB_PATH = process.env.SQLITE_DB_PATH || '/home/ubuntu/foodmo/prisma/foodmo.db';
const SECRET = (process.env.VPS_DB_SECRET || '').trim();

if (!SECRET || SECRET.length < 32) {
  console.error('FATAL: VPS_DB_SECRET must be set (>= 32 chars)');
  process.exit(1);
}

const secretBuf = Buffer.from(SECRET, 'utf8');

function checkSecret(headerVal) {
  if (!headerVal || typeof headerVal !== 'string') return false;
  const buf = Buffer.from(headerVal.trim(), 'utf8');
  if (buf.length !== secretBuf.length) return false;
  return crypto.timingSafeEqual(buf, secretBuf);
}

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 5000;');
db.exec('PRAGMA foreign_keys = ON;');

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 5 * 1024 * 1024) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  if (!checkSecret(req.headers['x-origin-secret'])) {
    return sendJson(res, 403, { ok: false, error: 'Forbidden' });
  }

  if (req.method === 'GET' && req.url === '/health') {
    return sendJson(res, 200, { ok: true, db: DB_PATH });
  }

  if (req.method !== 'POST' || req.url !== '/sql') {
    return sendJson(res, 404, { ok: false, error: 'Not found' });
  }

  try {
    const raw = await readBody(req);
    const { sql, params = [], mode = 'all' } = JSON.parse(raw);
    if (!sql || typeof sql !== 'string') {
      return sendJson(res, 400, { ok: false, error: 'Missing sql' });
    }
    const stmt = db.prepare(sql);
    const bindParams = Array.isArray(params) ? params : [];

    if (mode === 'first') {
      const row = stmt.get(...bindParams);
      return sendJson(res, 200, { ok: true, result: row ?? null });
    }
    if (mode === 'run') {
      const info = stmt.run(...bindParams);
      return sendJson(res, 200, {
        ok: true,
        meta: { changes: Number(info.changes || 0), last_row_id: Number(info.lastInsertRowid || 0) },
      });
    }
    const rows = stmt.all(...bindParams);
    return sendJson(res, 200, { ok: true, results: rows });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Foodmo SQLite bridge listening on ${HOST}:${PORT} -> ${DB_PATH}`);
});
