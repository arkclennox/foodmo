#!/usr/bin/env node
/**
 * Fold duplicate listing categories into one in the local SQLite snapshot
 * (prisma/foodmo.db). Runs before every static build: the master database is on
 * the VPS and `npm run db:pull-vps` copies it over this snapshot, so a duplicate
 * that still exists there would otherwise bring back pages that
 * public/_redirects sends elsewhere.
 *
 * On the VPS that file is the master itself, so there the merge is permanent.
 * Safe to run repeatedly. The pairs live in cloudflare/api-worker/src/categories.js.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { MERGED_CATEGORIES } from '../cloudflare/api-worker/src/categories.js';

const DB = 'prisma/foodmo.db';

if (!existsSync(DB)) {
  console.error(`${DB} not found; run "npm run db:pull-vps" first.`);
  process.exit(1);
}

const sql = Object.entries(MERGED_CATEGORIES)
  .flatMap(([from, to]) => {
    const id = (slug) => `(SELECT id FROM "Category" WHERE slug = '${slug}')`;
    // Without the target category the listings would lose their category.
    const ready = `EXISTS (SELECT 1 FROM "Category" WHERE slug = '${to}')`;
    return [
      `UPDATE "Listing" SET "categoryId" = ${id(to)} WHERE "categoryId" = ${id(from)} AND ${ready};`,
      `UPDATE "Article" SET "categoryId" = ${id(to)} WHERE "categoryId" = ${id(from)} AND ${ready};`,
      `UPDATE "Article" SET "contentHtml" = REPLACE("contentHtml", '/${from}"', '/${to}"') WHERE "contentHtml" LIKE '%/${from}"%';`,
      `UPDATE "Article" SET "contentMarkdown" = REPLACE("contentMarkdown", '/${from})', '/${to})') WHERE "contentMarkdown" LIKE '%/${from})%';`,
      // Keep the introduction if only the old category had one.
      `UPDATE "Category" SET "description" = (SELECT "description" FROM "Category" WHERE slug = '${from}') WHERE slug = '${to}' AND COALESCE("description", '') = '' AND EXISTS (SELECT 1 FROM "Category" WHERE slug = '${from}');`,
      `DELETE FROM "Category" WHERE slug = '${from}' AND ${ready};`,
    ];
  })
  .join('\n');

const names = `UPDATE "Category" SET "description" = REPLACE("description", 'kafe', 'cafe') WHERE slug = 'cafe';`;

const result = spawnSync('sqlite3', ['-bail', '-cmd', '.timeout 10000', DB, `BEGIN;\n${sql}\n${names}\nCOMMIT;`], { stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`Categories merged: ${Object.entries(MERGED_CATEGORIES).map((m) => m.join(' -> ')).join(', ')}`);
