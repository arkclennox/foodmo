#!/usr/bin/env node
/**
 * Build the static export into ./out (using .next-static so a running
 * foodmo-api server using .next is never disturbed) and deploy to Cloudflare.
 */
import { spawnSync } from 'node:child_process';
import { config } from 'dotenv';

config({ path: '.env.local' });
config();

const env = { ...process.env };
if (!env.CLOUDFLARE_API_TOKEN && env.CLOUDFLARE_D1_TOKEN) {
  env.CLOUDFLARE_API_TOKEN = env.CLOUDFLARE_D1_TOKEN;
}

// Refresh local SQLite snapshot from D1 (when not already in local fallback mode)
// so `build:static` reads ~5,200 pages from local SQLite (0 D1 row reads!).
if (env.USE_LOCAL_SQLITE !== '1') {
  const b = spawnSync('node', ['scripts/backup-d1-to-sqlite.mjs'], { stdio: 'inherit', env });
  if (b.status !== 0) {
    console.warn('WARN: D1 export failed; falling back to existing prisma/foodmo.db if present.');
  }
}

const buildEnv = {
  ...env,
  USE_LOCAL_SQLITE: '1',
  DATABASE_URL: 'file:./foodmo.db',
};

function run(cmd, args, customEnv = env) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env: customEnv });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

run('npm', ['run', 'build:static'], buildEnv);
run('npx', ['wrangler', 'deploy'], env);
