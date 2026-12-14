import { Router, type Request, type Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { db } from '../config/database.js';
import { admin } from '../middleware/auth.js';
import { alertSchema, alertStatuses, severities } from '../validators/schemas.js';
import { HttpError, id, ok, paged, pagination, query, requireRecord } from '../utils/http.js';
import { checkPlantAsset, relations } from '../services/relationships.js';

export const alertRoutes = Router();
export async function listAlerts(req: Request, res: Response, fixedPlantId?: string) {
  const { page, limit, skip } = pagination(req);
  const plantId = fixedPlantId ?? query(req, 'plantId');
  const severity = query(req, 'severity');
  const status = query(req, 'status');
  const where: Prisma.AlertWhereInput = {
    ...(plantId ? { plantId } : {}),
    ...(severity ? { severity: z.enum(severities).parse(severity) } : {}),
    ...(status ? { status: z.enum(alertStatuses).parse(status) } : {}),
  };
  const [alerts, total] = await Promise.all([
    db.alert.findMany({
      where,
      include: relations,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    db.alert.count({ where }),
  ]);
  paged(res, alerts, total, page, limit);
}
alertRoutes.get('/', (req, res) => listAlerts(req, res));
alertRoutes.post('/', admin, async (req, res) => {
  const data = alertSchema.parse(req.body);
  await checkPlantAsset(data.plantId, data.assetId);
  ok(res, await db.alert.create({ data, include: relations }), 201);
});
async function transition(req: Request, res: Response, forcedStatus?: 'ACKNOWLEDGED' | 'RESOLVED') {
  const status =
    forcedStatus ??
    z.object({ status: z.enum(['ACKNOWLEDGED', 'RESOLVED']) }).parse(req.body).status;
  const alert = requireRecord(await db.alert.findUnique({ where: { id: id(req) } }), 'Alert');
  if (alert.status === 'RESOLVED' && status === 'ACKNOWLEDGED')
    throw new HttpError(409, 'A resolved alert cannot be acknowledged again');
  ok(
    res,
    await db.alert.update({
      where: { id: alert.id },
      data: {
        status,
        acknowledgedAt: alert.acknowledgedAt ?? new Date(),
        ...(status === 'RESOLVED' ? { resolvedAt: alert.resolvedAt ?? new Date() } : {}),
      },
      include: relations,
    }),
  );
}
alertRoutes.patch('/:id', admin, (req, res) => transition(req, res));
alertRoutes.patch('/:id/acknowledge', admin, (req, res) => transition(req, res, 'ACKNOWLEDGED'));
alertRoutes.patch('/:id/resolve', admin, (req, res) => transition(req, res, 'RESOLVED'));
