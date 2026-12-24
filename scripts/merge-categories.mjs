#!/usr/bin/env node
/**
 * Fold duplicate listing categories into one in the local SQLite snapshot
 * (prisma/foodmo.db). Runs before every static build: the master database is on
 * the VPS and `npm run db:pull-vps` copies it over this snapshot, so a duplicate
 * that still exists there would otherwise bring back pages that
 * public/_redirects sends elsewhere.
 *
 * Safe to run repeatedly. Adding a pair here also needs its redirects in
 * public/_redirects.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

/** old slug -> slug that stays */
const MERGES = { 'restoran-bakso': 'bakso' };

const DB = 'prisma/foodmo.db';

if (!existsSync(DB)) {
  console.error(`${DB} not found; run "npm run db:pull-vps" first.`);
  process.exit(1);
}

const sql = Object.entries(MERGES)
  .flatMap(([from, to]) => {
    const id = (slug) => `(SELECT id FROM "Category" WHERE slug = '${slug}')`;
    // Without the target category the listings would lose their category.
    const ready = `EXISTS (SELECT 1 FROM "Category" WHERE slug = '${to}')`;
    return [
      `UPDATE "Listing" SET "categoryId" = ${id(to)} WHERE "categoryId" = ${id(from)} AND ${ready};`,
      `UPDATE "Article" SET "categoryId" = ${id(to)} WHERE "categoryId" = ${id(from)} AND ${ready};`,
      `UPDATE "Article" SET "contentHtml" = REPLACE("contentHtml", '/${from}"', '/${to}"') WHERE "contentHtml" LIKE '%/${from}"%';`,
      `DELETE FROM "Category" WHERE slug = '${from}' AND ${ready};`,
    ];
  })
  .join('\n');

const result = spawnSync('sqlite3', ['-bail', DB, `BEGIN;\n${sql}\nCOMMIT;`], { stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`Categories merged: ${Object.entries(MERGES).map((m) => m.join(' -> ')).join(', ')}`);
