import { Router } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { db } from '../config/database.js';
import { admin } from '../middleware/auth.js';
import { plantSchema, plantStatuses } from '../validators/schemas.js';
import { id, ok, paged, pagination, query, requireRecord } from '../utils/http.js';
import { dateRange, performance, plantMetrics } from '../services/performance.js';

export const plantRoutes = Router();
plantRoutes.get('/', async (req, res) => {
  const { page, limit, skip, order } = pagination(req);
  const q = query(req, 'q');
  const status = query(req, 'status');
  const sort = z
    .enum(['name', 'location', 'capacityMWp', 'status', 'updatedAt', 'plantCode'])
    .parse(query(req, 'sort') ?? 'name');
  const where: Prisma.SolarPlantWhereInput = {
    ...(status ? { status: z.enum(plantStatuses).parse(status) } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q } },
            { location: { contains: q } },
            { plantCode: { contains: q } },
          ],
        }
      : {}),
  };
  const [plants, total] = await Promise.all([
    db.solarPlant.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ [sort]: order }, { id: 'asc' }],
    }),
    db.solarPlant.count({ where }),
  ]);
  const metrics = await plantMetrics(plants.map((plant) => plant.id));
  paged(
    res,
    plants.map((plant) => ({ ...plant, ...metrics.get(plant.id) })),
    total,
    page,
    limit,
  );
});
plantRoutes.post('/', admin, async (req, res) => {
  ok(res, await db.solarPlant.create({ data: plantSchema.parse(req.body) }), 201);
});
plantRoutes.get('/:id', async (req, res) => {
  const plant = requireRecord(await db.solarPlant.findUnique({ where: { id: id(req) } }), 'Plant');
  const metrics = await plantMetrics([plant.id]);
  ok(res, { ...plant, ...metrics.get(plant.id) });
});
plantRoutes.patch('/:id', admin, async (req, res) => {
  ok(
    res,
    await db.solarPlant.update({
      where: { id: id(req) },
      data: plantSchema.partial().parse(req.body),
    }),
  );
});
plantRoutes.delete('/:id', admin, async (req, res) => {
  await db.solarPlant.delete({ where: { id: id(req) } });
  ok(res, null);
});
plantRoutes.get('/:id/overview', async (req, res) => {
  const plant = requireRecord(await db.solarPlant.findUnique({ where: { id: id(req) } }), 'Plant');
  const [metrics, assetHealth] = await Promise.all([
    plantMetrics([plant.id]),
    db.asset.groupBy({ by: ['status'], where: { plantId: plant.id }, _count: true }),
  ]);
  ok(res, {
    ...plant,
    ...metrics.get(plant.id),
    assetHealth: assetHealth.map((group) => ({ name: group.status, value: group._count })),
  });
});
plantRoutes.get('/:id/performance', async (req, res) => {
  const { from, to } = dateRange(req);
  ok(res, await performance(from, to, id(req)));
});
