import { createReview, listReviews } from '../../../../cloudflare/api-worker/src/reviews.js';
import { ApiError } from '../../../../cloudflare/api-worker/src/handlers.js';
import { apiError, apiSuccess, ERR } from '@/lib/api-response';
import { prisma } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** The public site posts to api.foodmo.id; this route runs the same code locally. */
const env = {
  API_KEY_HASH_SECRET: process.env.API_KEY_HASH_SECRET,
  DB: {
    prepare(sql: string) {
      let params: unknown[] = [];
      const all = () => prisma.$queryRawUnsafe<Record<string, unknown>[]>(sql, ...params);
      const stmt = {
        bind(...args: unknown[]) {
          params = args;
          return stmt;
        },
        first: async () => (await all())[0] ?? null,
        all: async () => ({ results: await all() }),
        run: () => prisma.$executeRawUnsafe(sql, ...params),
      };
      return stmt;
    },
  },
};

function gagal(err: unknown) {
  if (err instanceof ApiError) {
    const e = err as unknown as { status: number; code: string; message: string };
    return apiError({ code: e.code, message: e.message }, { status: e.status });
  }
  console.error('[reviews]', err);
  return ERR.server();
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  try {
    return apiSuccess(await listReviews(env, { listing: q.get('listing'), page: q.get('page') }));
  } catch (err) {
    return gagal(err);
  }
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return ERR.validation('Body harus JSON');
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
    return apiSuccess(await createReview(env, body, ip), { status: 201 });
  } catch (err) {
    return gagal(err);
  }
}
