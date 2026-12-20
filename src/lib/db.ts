import { PrismaClient } from '@prisma/client';
import { PrismaD1 } from '@prisma/adapter-d1';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/** Errors that mean a transient network/pooler hiccup, not a bad query. */
const RETRYABLE_CODES = new Set(['P1001', 'P1002', 'P1017', 'P2024']);

function isConnectionError(err: unknown): boolean {
  const e = err as { code?: string; message?: string } | null;
  if (e?.code && RETRYABLE_CODES.has(e.code)) return true;
  return /Can't reach database server|Closed|Connection terminated|ECONNRESET|ETIMEDOUT|fetch failed|429|502|503|504/i.test(
    e?.message ?? '',
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function createPrismaClient(): PrismaClient {
  const useLocalSqlite = process.env.USE_LOCAL_SQLITE === '1';
  const d1Token = process.env.CLOUDFLARE_D1_TOKEN;
  const d1AccountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const d1DatabaseId = process.env.CLOUDFLARE_DATABASE_ID;

  const log: ('error' | 'warn')[] =
    process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'];

  const base =
    !useLocalSqlite && d1Token && d1AccountId && d1DatabaseId
      ? new PrismaClient({
          adapter: new PrismaD1({
            CLOUDFLARE_D1_TOKEN: d1Token,
            CLOUDFLARE_ACCOUNT_ID: d1AccountId,
            CLOUDFLARE_DATABASE_ID: d1DatabaseId,
          }),
          log,
        })
      : new PrismaClient({ log });

  // The static build runs thousands of read queries in a row; a short network
  // or rate-limit hiccup shouldn't fail the whole export.
  if (process.env.STATIC_EXPORT !== '1') return base;
  return base.$extends({
    query: {
      async $allOperations({ args, query }) {
        for (let attempt = 0; ; attempt++) {
          try {
            return await query(args);
          } catch (err) {
            if (attempt >= 5 || !isConnectionError(err)) throw err;
            await sleep(Math.min(2000 * 2 ** attempt, 30000));
          }
        }
      },
    },
  }) as unknown as PrismaClient;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = prisma;

/** Case-insensitive duplicate check (SQLite/D1-compatible). */
export async function findDuplicateListing(
  name: string,
  cityId: string | null | undefined,
  excludeId?: string,
) {
  const target = name.trim().toLowerCase();
  const candidates = await prisma.listing.findMany({
    where: {
      cityId: cityId || null,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true, name: true },
  });
  return candidates.find((c) => c.name.trim().toLowerCase() === target) ?? null;
}
