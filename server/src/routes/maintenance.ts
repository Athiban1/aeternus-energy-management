import { Router, type Request, type Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { db } from '../config/database.js';
import { admin } from '../middleware/auth.js';
import { maintenanceSchema, maintenanceStatuses, maintenanceTypes } from '../validators/schemas.js';
import { id, ok, paged, pagination, query, requireRecord } from '../utils/http.js';
import { checkPlantAsset, relations } from '../services/relationships.js';

export const maintenanceRoutes = Router();
export async function listMaintenance(req: Request, res: Response, fixedPlantId?: string) {
  const { page, limit, skip } = pagination(req);
  const plantId = fixedPlantId ?? query(req, 'plantId');
  const assetId = query(req, 'assetId');
  const type = query(req, 'type');
  const status = query(req, 'status');
  const where: Prisma.MaintenanceLogWhereInput = {
    ...(plantId ? { plantId } : {}),
    ...(assetId ? { assetId } : {}),
    ...(type ? { type: z.enum(maintenanceTypes).parse(type) } : {}),
    ...(status ? { status: z.enum(maintenanceStatuses).parse(status) } : {}),
  };
  const [records, total] = await Promise.all([
    db.maintenanceLog.findMany({
      where,
      include: relations,
      skip,
      take: limit,
      orderBy: { scheduledDate: 'desc' },
    }),
    db.maintenanceLog.count({ where }),
  ]);
  paged(res, records, total, page, limit);
}
maintenanceRoutes.get('/', (req, res) => listMaintenance(req, res));
maintenanceRoutes.post('/', admin, async (req, res) => {
  const data = maintenanceSchema.parse(req.body);
  await checkPlantAsset(data.plantId, data.assetId);
  if (data.status === 'COMPLETED' && !data.completedDate) data.completedDate = new Date();
  if (data.status !== 'COMPLETED') data.completedDate = null;
  ok(res, await db.maintenanceLog.create({ data, include: relations }), 201);
});
maintenanceRoutes.patch('/:id', admin, async (req, res) => {
  const data = maintenanceSchema.partial().parse(req.body);
  const existing = requireRecord(
    await db.maintenanceLog.findUnique({ where: { id: id(req) } }),
    'Maintenance record',
  );
  await checkPlantAsset(
    data.plantId ?? existing.plantId,
    data.assetId === undefined ? existing.assetId : data.assetId,
  );
  const status = data.status ?? existing.status;
  data.completedDate =
    status === 'COMPLETED' ? (data.completedDate ?? existing.completedDate ?? new Date()) : null;
  ok(res, await db.maintenanceLog.update({ where: { id: id(req) }, data, include: relations }));
});
maintenanceRoutes.delete('/:id', admin, async (req, res) => {
  await db.maintenanceLog.delete({ where: { id: id(req) } });
  ok(res, null);
});
