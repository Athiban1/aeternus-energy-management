import { Router, type Request, type Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { db } from '../config/database.js';
import { admin } from '../middleware/auth.js';
import { assetSchema, assetStatuses, assetTypes } from '../validators/schemas.js';
import { HttpError, id, ok, paged, pagination, query, requireRecord } from '../utils/http.js';
import { checkPlantAsset } from '../services/relationships.js';

export const assetRoutes = Router();
const include = { plant: { select: { id: true, name: true } } } as const;
export async function listAssets(req: Request, res: Response, fixedPlantId?: string) {
  const { page, limit, skip, order } = pagination(req);
  const q = query(req, 'q');
  const plantId = fixedPlantId ?? query(req, 'plantId');
  const type = query(req, 'type');
  const status = query(req, 'status');
  const where: Prisma.AssetWhereInput = {
    ...(plantId ? { plantId } : {}),
    ...(type ? { type: z.enum(assetTypes).parse(type) } : {}),
    ...(status ? { status: z.enum(assetStatuses).parse(status) } : {}),
    ...(q ? { OR: [{ name: { contains: q } }, { serialNumber: { contains: q } }] } : {}),
  };
  const [assets, total] = await Promise.all([
    db.asset.findMany({ where, include, skip, take: limit, orderBy: { name: order } }),
    db.asset.count({ where }),
  ]);
  paged(res, assets, total, page, limit);
}
assetRoutes.get('/', (req, res) => listAssets(req, res));
assetRoutes.post('/', admin, async (req, res) => {
  const data = assetSchema.parse(req.body);
  await checkPlantAsset(data.plantId);
  ok(res, await db.asset.create({ data, include }), 201);
});
assetRoutes.get('/:id', async (req, res) => {
  ok(
    res,
    requireRecord(
      await db.asset.findUnique({
        where: { id: id(req) },
        include: {
          ...include,
          maintenanceRecords: { orderBy: { scheduledDate: 'desc' } },
          alerts: { orderBy: { createdAt: 'desc' }, take: 20 },
        },
      }),
      'Asset',
    ),
  );
});
assetRoutes.patch('/:id', admin, async (req, res) => {
  const data = assetSchema.partial().parse(req.body);
  const existing = requireRecord(
    await db.asset.findUnique({
      where: { id: id(req) },
      include: { _count: { select: { maintenanceRecords: true, alerts: true } } },
    }),
    'Asset',
  );
  if (
    data.plantId &&
    data.plantId !== existing.plantId &&
    (existing._count.maintenanceRecords || existing._count.alerts)
  )
    throw new HttpError(
      409,
      'An asset with historical maintenance or alerts cannot be moved to another plant',
    );
  await checkPlantAsset(data.plantId ?? existing.plantId);
  ok(res, await db.asset.update({ where: { id: id(req) }, data, include }));
});
assetRoutes.delete('/:id', admin, async (req, res) => {
  await db.asset.delete({ where: { id: id(req) } });
  ok(res, null);
});
