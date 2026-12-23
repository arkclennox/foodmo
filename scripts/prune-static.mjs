#!/usr/bin/env node
/**
 * Next writes a <page>.txt (RSC payload) beside every <page>.html. They only
 * speed up client-side navigation; without them next/link falls back to a
 * normal page load. Dropping them halves the file count, which Cloudflare
 * Workers Free caps at 20,000 per deploy. Files without an .html twin
 * (robots.txt, ads.txt) are kept.
 */
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const FREE_PLAN_LIMIT = 20_000;
const dir = process.argv[2] ?? 'out';

let removed = 0;
let kept = 0;
for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  if (file.endsWith('.txt') && existsSync(file.replace(/\.txt$/, '.html'))) {
    rmSync(file);
    removed++;
  } else {
    kept++;
  }
}

console.log(`Static export: ${kept} files (${removed} RSC payloads removed).`);
if (kept > FREE_PLAN_LIMIT) {
  console.warn(`WARN: over the Workers Free limit of ${FREE_PLAN_LIMIT} files; the deploy will fail on that plan.`);
} else if (kept > FREE_PLAN_LIMIT * 0.9) {
  console.warn(`WARN: close to the Workers Free limit of ${FREE_PLAN_LIMIT} files.`);
}
