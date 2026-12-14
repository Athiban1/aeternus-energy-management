import { Router, type Request, type Response } from 'express';
import bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { db } from '../config/database.js';
import { admin } from '../middleware/auth.js';
import { HttpError, id, ok, requireRecord } from '../utils/http.js';
import { preferencesSchema, userSchema } from '../validators/schemas.js';
import { publicUserSelect } from './auth.js';

export const userRoutes = Router();
userRoutes.get('/', async (_req, res) => {
  ok(res, await db.user.findMany({ select: publicUserSelect, orderBy: { name: 'asc' } }));
});
userRoutes.post('/', admin, async (req, res) => {
  const { password, ...data } = userSchema.parse(req.body);
  ok(
    res,
    await db.user.create({
      data: { ...data, passwordHash: await bcrypt.hash(password, 12), preferences: { create: {} } },
      select: publicUserSelect,
    }),
    201,
  );
});
export async function updateProfile(req: Request, res: Response) {
  const { preferences, ...data } = z
    .object({
      name: z.string().trim().min(1).max(120).optional(),
      preferences: preferencesSchema.optional(),
    })
    .parse(req.body);
  ok(
    res,
    await db.user.update({
      where: { id: req.user!.id },
      data: {
        ...data,
        ...(preferences
          ? { preferences: { upsert: { create: preferences, update: preferences } } }
          : {}),
      },
      select: publicUserSelect,
    }),
  );
}
userRoutes.patch('/me/profile', updateProfile);
userRoutes.get('/me/preferences', async (req, res) => {
  ok(
    res,
    (await db.userPreference.findUnique({ where: { userId: req.user!.id } })) ?? {
      compact: false,
      preferredTheme: 'light',
      preferredTimeRange: 7,
    },
  );
});
userRoutes.patch('/me/preferences', async (req, res) => {
  const data = preferencesSchema.parse(req.body);
  ok(
    res,
    await db.userPreference.upsert({
      where: { userId: req.user!.id },
      create: { userId: req.user!.id, ...data },
      update: data,
    }),
  );
});
userRoutes.patch('/:id', admin, async (req, res) => {
  const data = z.object({ role: z.enum(['ADMIN', 'VIEWER']) }).parse(req.body);
  const user = await db.$transaction(
    async (tx) => {
      const target = requireRecord(await tx.user.findUnique({ where: { id: id(req) } }), 'User');
      if (
        target.role === 'ADMIN' &&
        data.role === 'VIEWER' &&
        (await tx.user.count({ where: { role: 'ADMIN' } })) <= 1
      )
        throw new HttpError(409, 'The last administrator cannot be demoted');
      return tx.user.update({ where: { id: id(req) }, data, select: publicUserSelect });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
  ok(res, user);
});
userRoutes.delete('/:id', admin, async (req, res) => {
  await db.$transaction(
    async (tx) => {
      const user = requireRecord(await tx.user.findUnique({ where: { id: id(req) } }), 'User');
      if (user.role === 'ADMIN' && (await tx.user.count({ where: { role: 'ADMIN' } })) <= 1)
        throw new HttpError(409, 'The last administrator cannot be deleted');
      await tx.user.delete({ where: { id: user.id } });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
  ok(res, null);
});
