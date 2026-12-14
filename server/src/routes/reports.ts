import { Router } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { csvValue, query } from '../utils/http.js';
import { dateRange } from '../services/performance.js';
export const reportRoutes = Router();
reportRoutes.get('/:type', async (req, res) => {
  const type = z
    .enum(['plants', 'assets', 'energy', 'generation', 'maintenance'])
    .parse(req.params.type);
  const plantId = query(req, 'plantId');
  const { from, to } = dateRange(req, 30);
  let headers: string[];
  let rows: unknown[][];
  if (type === 'plants') {
    const records = await db.solarPlant.findMany({
      where: plantId ? { id: plantId } : {},
      orderBy: { name: 'asc' },
    });
    headers = ['Plant code', 'Name', 'Location', 'Capacity (MWp)', 'Status', 'Commissioned date'];
    rows = records.map((record) => [
      record.plantCode,
      record.name,
      record.location,
      record.capacityMWp,
      record.status,
      record.commissionedDate,
    ]);
  } else if (type === 'assets') {
    const records = await db.asset.findMany({
      where: plantId ? { plantId } : {},
      include: { plant: true },
      orderBy: { name: 'asc' },
    });
    headers = [
      'Plant',
      'Name',
      'Serial number',
      'Type',
      'Status',
      'Manufacturer',
      'Model',
      'Location',
    ];
    rows = records.map((record) => [
      record.plant.name,
      record.name,
      record.serialNumber,
      record.type,
      record.status,
      record.manufacturer,
      record.model,
      record.location,
    ]);
  } else if (type === 'maintenance') {
    const records = await db.maintenanceLog.findMany({
      where: { ...(plantId ? { plantId } : {}), scheduledDate: { gte: from, lt: to } },
      include: { plant: true, asset: true },
      orderBy: { scheduledDate: 'asc' },
    });
    headers = [
      'Plant',
      'Asset',
      'Title',
      'Type',
      'Status',
      'Technician',
      'Scheduled UTC',
      'Completed UTC',
      'Notes',
    ];
    rows = records.map((record) => [
      record.plant.name,
      record.asset?.name,
      record.title,
      record.type,
      record.status,
      record.technician,
      record.scheduledDate,
      record.completedDate,
      record.notes,
    ]);
  } else {
    const records = await db.energyReading.findMany({
      where: {
        ...(plantId ? { plantId } : {}),
        timestamp: { gt: from, lt: new Date(to.getTime() + 3600000) },
      },
      include: { plant: true },
      orderBy: { timestamp: 'asc' },
    });
    headers = [
      'Plant',
      'Interval end UTC',
      'Interval minutes',
      'Average power (MW)',
      'Energy in selected range (MWh)',
      'Consumption (MW)',
      'Irradiance (W/m2)',
      'Module temperature (C)',
      'Source',
    ];
    rows = records.map((record) => {
      const duration =
        Math.max(
          0,
          Math.min(record.timestamp.getTime(), to.getTime()) -
            Math.max(record.timestamp.getTime() - record.intervalMinutes * 60000, from.getTime()),
        ) / 3600000;
      return [
        record.plant.name,
        record.timestamp,
        record.intervalMinutes,
        record.powerMW,
        record.powerMW.toNumber() * duration,
        record.consumptionMW,
        record.irradiance,
        record.moduleTemperature,
        record.source,
      ];
    });
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="aeternus-${type}.csv"`);
  res.send(
    '\uFEFF' + [headers, ...rows].map((row) => row.map(csvValue).join(',')).join('\r\n') + '\r\n',
  );
});
