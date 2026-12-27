#!/usr/bin/env node
/**
 * Build the public site as a static export into ./out.
 *
 * `output: 'export'` cannot include the admin panel, API routes or middleware
 * (they need a server), so they are moved aside for the duration of the build
 * and always put back afterwards. If a previous run was interrupted, the
 * leftovers in .static-stash are restored first.
 *
 * The same goes for .next: on the VPS it holds the build the admin server runs
 * from, and a static build in its place leaves the admin without its pages.
 */
import { existsSync, mkdirSync, renameSync, rmSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const STASH = '.static-stash';
const MOVES = [
  ['src/app/admin', `${STASH}/admin`],
  ['src/app/api', `${STASH}/api`],
  ['src/middleware.ts', `${STASH}/middleware.ts`],
];
const SERVER_BUILD = `${STASH}/next`;

function restore() {
  if (existsSync(SERVER_BUILD)) {
    rmSync('.next', { recursive: true, force: true });
    renameSync(SERVER_BUILD, '.next');
  }
  for (const [orig, stashed] of MOVES) {
    if (existsSync(stashed) && !existsSync(orig)) renameSync(stashed, orig);
  }
  if (existsSync(STASH) && readdirSync(STASH).length === 0) rmSync(STASH, { recursive: true });
}

const merge = spawnSync('node', ['scripts/merge-categories.mjs'], { stdio: 'inherit' });
if (merge.status !== 0) process.exit(merge.status ?? 1);

restore();
mkdirSync(STASH, { recursive: true });
for (const [orig, stashed] of MOVES) {
  if (existsSync(orig)) renameSync(orig, stashed);
}
if (existsSync('.next/server/app/admin')) renameSync('.next', SERVER_BUILD);

let status = 1;
try {
  rmSync('out', { recursive: true, force: true });
  // Drop Next's data cache (unstable_cache results) so every build reads fresh
  // content from the database instead of reusing the previous build's data.
  rmSync('.next/cache', { recursive: true, force: true });
  const r = spawnSync('npx', ['next', 'build'], {
    stdio: 'inherit',
    env: { ...process.env, STATIC_EXPORT: '1' },
  });
  status = r.status ?? 1;
  if (status === 0) {
    status = spawnSync('node', ['scripts/prune-static.mjs', 'out'], { stdio: 'inherit' }).status ?? 1;
  }
} finally {
  restore();
}
process.exit(status);
