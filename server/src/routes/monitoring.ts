import { Router } from 'express';
import { db } from '../config/database.js';
import { admin } from '../middleware/auth.js';
import { ok, paged, pagination, query } from '../utils/http.js';
import { dateRange, performance, plantMetrics } from '../services/performance.js';
import { numeric, round, utcDay } from '../services/energy.js';
import { checkPlantAsset, relations } from '../services/relationships.js';
import { telemetrySchema } from '../validators/schemas.js';

export const monitoringRoutes = Router();
async function dashboard() {
  const today = utcDay();
  const tomorrow = new Date(today.getTime() + 86400000);
  const week = new Date(today.getTime() - 6 * 86400000);
  const [
    plants,
    maintenanceAssets,
    criticalAlerts,
    unreadAlerts,
    recentAlerts,
    recentMaintenance,
    generation,
  ] = await Promise.all([
    db.solarPlant.findMany(),
    db.asset.count({ where: { status: 'UNDER_MAINTENANCE' } }),
    db.alert.count({ where: { severity: 'CRITICAL', status: { not: 'RESOLVED' } } }),
    db.alert.count({ where: { status: 'OPEN' } }),
    db.alert.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: relations }),
    db.maintenanceLog.findMany({ take: 5, orderBy: { updatedAt: 'desc' }, include: relations }),
    performance(week, tomorrow),
  ]);
  const metrics = await plantMetrics(plants.map((plant) => plant.id));
  const statusCounts = new Map<string, number>();
  for (const plant of plants)
    statusCounts.set(plant.status, (statusCounts.get(plant.status) ?? 0) + 1);
  const measured = [...metrics.values()].filter((metric) => metric.currentPowerMW !== null);
  return {
    totalPlants: plants.length,
    capacityMWp: round(plants.reduce((sum, plant) => sum + numeric(plant.capacityMWp), 0)),
    currentPowerMW: measured.length
      ? round(measured.reduce((sum, metric) => sum + (metric.currentPowerMW ?? 0), 0))
      : null,
    todayEnergyMWh: round(
      [...metrics.values()].reduce((sum, metric) => sum + metric.todayEnergyMWh, 0),
    ),
    operationalPlants: statusCounts.get('OPERATIONAL') ?? 0,
    offlinePlants: statusCounts.get('OFFLINE') ?? 0,
    maintenanceAssets,
    criticalAlerts,
    unreadAlerts,
    statusDistribution: [...statusCounts].map(([name, value]) => ({ name, value })),
    dailyPower: generation.power.filter((reading) => new Date(reading.timestamp) >= today),
    weeklyEnergy: generation.daily,
    plantComparison: plants.map((plant) => ({
      id: plant.id,
      name: plant.name,
      energyMWh: metrics.get(plant.id)?.todayEnergyMWh ?? 0,
    })),
    recentAlerts,
    recentMaintenance,
  };
}
monitoringRoutes.get('/dashboard', async (_req, res) => {
  ok(res, await dashboard());
});
monitoringRoutes.get('/dashboard/summary', async (_req, res) => {
  ok(res, await dashboard());
});
monitoringRoutes.get('/dashboard/generation', async (req, res) => {
  const { from, to } = dateRange(req);
  ok(res, await performance(from, to));
});
monitoringRoutes.get('/dashboard/plant-status', async (_req, res) => {
  const groups = await db.solarPlant.groupBy({ by: ['status'], _count: true });
  ok(
    res,
    groups.map((group) => ({ name: group.status, value: group._count })),
  );
});
monitoringRoutes.get('/dashboard/recent-activity', async (_req, res) => {
  const [alerts, maintenance] = await Promise.all([
    db.alert.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: relations }),
    db.maintenanceLog.findMany({ take: 5, orderBy: { updatedAt: 'desc' }, include: relations }),
  ]);
  ok(res, { alerts, maintenance });
});
monitoringRoutes.get('/performance', async (req, res) => {
  const { from, to } = dateRange(req);
  ok(res, await performance(from, to, query(req, 'plantId')));
});
monitoringRoutes.get('/telemetry', async (req, res) => {
  const { from, to } = dateRange(req);
  const { page, limit, skip } = pagination(req);
  const plantId = query(req, 'plantId');
  const where = { ...(plantId ? { plantId } : {}), timestamp: { gte: from, lt: to } };
  const [readings, total] = await Promise.all([
    db.energyReading.findMany({
      where,
      skip,
      take: limit,
      orderBy: { timestamp: 'desc' },
      include: { plant: { select: { id: true, name: true } } },
    }),
    db.energyReading.count({ where }),
  ]);
  paged(res, readings, total, page, limit);
});
monitoringRoutes.post('/telemetry', admin, async (req, res) => {
  const data = telemetrySchema.parse(req.body);
  await checkPlantAsset(data.plantId);
  ok(res, await db.energyReading.create({ data }), 201);
});
