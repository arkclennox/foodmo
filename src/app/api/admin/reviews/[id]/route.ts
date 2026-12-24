import { z } from 'zod';
import { prisma } from '@/lib/db';
import { apiSuccess, ERR } from '@/lib/api-response';

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({ status: z.enum(['pending', 'approved', 'rejected']) });

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return ERR.validation('Status tidak valid');
  const { count } = await prisma.review.updateMany({ where: { id }, data: parsed.data });
  return count ? apiSuccess({ ok: true }) : ERR.notFound('Ulasan tidak ditemukan');
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params;
  await prisma.review.deleteMany({ where: { id } });
  return apiSuccess({ ok: true });
}
