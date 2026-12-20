#!/usr/bin/env node
/**
 * Export Cloudflare D1 (foodmo-db) into the local SQLite backup at prisma/foodmo.db.
 * Also useful before `npm run build:static` so building ~5,200 static pages reads
 * from local SQLite (0 D1 row reads) instead of burning D1's free daily quota.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync, unlinkSync } from 'node:fs';
import { config } from 'dotenv';

config({ path: '.env.local' });
config();

const env = { ...process.env };
if (!env.CLOUDFLARE_API_TOKEN && env.CLOUDFLARE_D1_TOKEN) {
  env.CLOUDFLARE_API_TOKEN = env.CLOUDFLARE_D1_TOKEN;
}

const sqlDump = '/tmp/foodmo-d1-export.sql';
const tmpDb = 'prisma/foodmo.db.tmp';
const targetDb = 'prisma/foodmo.db';

rmSync(sqlDump, { force: true });
rmSync(tmpDb, { force: true });
mkdirSync('prisma', { recursive: true });

console.log('Exporting Cloudflare D1 (foodmo-db) ...');
const exp = spawnSync('npx', ['wrangler', 'd1', 'export', 'foodmo-db', '--remote', '--output', sqlDump], {
  stdio: 'inherit',
  env,
});
if (exp.status !== 0) process.exit(exp.status ?? 1);

console.log('Building local SQLite backup at', targetDb, '...');
const imp = spawnSync('sh', ['-c', `sqlite3 "${tmpDb}" < "${sqlDump}"`], { stdio: 'inherit' });
unlinkSync(sqlDump);
if (imp.status !== 0) {
  rmSync(tmpDb, { force: true });
  process.exit(imp.status ?? 1);
}

if (existsSync(targetDb)) rmSync(targetDb, { force: true });
renameSync(tmpDb, targetDb);
console.log('OK: D1 backed up to', targetDb);
