#!/usr/bin/env node
/**
 * Sync local SQLite (prisma/foodmo.db) up to Cloudflare D1 (foodmo-db) using
 * INSERT OR REPLACE so any rows added/edited while running in local SQLite
 * fallback mode are merged cleanly into D1 once the daily quota resets.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { config } from 'dotenv';

config({ path: '.env.local' });
config();

const env = { ...process.env };
if (!env.CLOUDFLARE_API_TOKEN && env.CLOUDFLARE_D1_TOKEN) {
  env.CLOUDFLARE_API_TOKEN = env.CLOUDFLARE_D1_TOKEN;
}

const dbPath = 'prisma/foodmo.db';
if (!existsSync(dbPath)) {
  console.error('Local SQLite backup not found:', dbPath);
  process.exit(1);
}

// Review is left out on purpose: visitors write it online, and pushing an older
// local copy would undo approvals.
const TABLES = ['User', 'Category', 'City', 'Listing', 'Article', 'ApiKey', 'ContactMessage'];
const outDir = '/tmp/foodmo-d1-push';
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

let part = 1;
for (const table of TABLES) {
  const dump = spawnSync('sqlite3', [dbPath, `.mode insert ${table}`, `SELECT * FROM "${table}";`], {
    encoding: 'utf8',
    maxBuffer: 100 * 1024 * 1024,
  });
  if (dump.status !== 0) {
    console.error(`Failed dumping ${table}:`, dump.stderr);
    process.exit(1);
  }
  const lines = dump.stdout
    .split('\n')
    .filter((l) => l.startsWith('INSERT INTO '))
    .map((l) => l.replace(/^INSERT INTO /, 'INSERT OR REPLACE INTO '));

  if (lines.length === 0) continue;

  const chunkSize = 400;
  for (let i = 0; i < lines.length; i += chunkSize) {
    const file = `${outDir}/${String(part++).padStart(3, '0')}_${table}.sql`;
    writeFileSync(file, lines.slice(i, i + chunkSize).join('\n') + '\n', 'utf8');
  }
}

const files = readdirSync(outDir).sort();
console.log(`Pushing ${files.length} SQL chunk(s) to Cloudflare D1 (foodmo-db)...`);
for (const f of files) {
  console.log('  ->', f);
  const r = spawnSync(
    'npx',
    ['wrangler', 'd1', 'execute', 'foodmo-db', '--remote', '--yes', '--file', `${outDir}/${f}`],
    { stdio: 'inherit', env },
  );
  if (r.status !== 0) {
    console.error('Stopped at', f);
    process.exit(r.status ?? 1);
  }
}

rmSync(outDir, { recursive: true, force: true });
console.log('OK: Local SQLite synced to Cloudflare D1 (foodmo-db).');
