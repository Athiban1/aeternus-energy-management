import type { Request } from 'express';
import { z } from 'zod';
import { db } from '../config/database.js';
import { aggregateEnergy, numeric, round, utcDay } from './energy.js';
import { HttpError, query } from '../utils/http.js';

export function dateRange(req: Request, defaultDays = 7) {
  const days = z.coerce
    .number()
    .pipe(z.union([z.literal(1), z.literal(7), z.literal(30)]))
    .parse(query(req, 'days') ?? defaultDays);
  const today = utcDay();
  const fromText = query(req, 'from');
  const toText = query(req, 'to');
  const isoDate = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(
      (value) =>
        !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value),
      'Invalid calendar date',
    );
  const from = fromText
    ? new Date(isoDate.parse(fromText))
    : new Date(today.getTime() - (days - 1) * 86400000);
  const to = toText
    ? new Date(new Date(isoDate.parse(toText)).getTime() + 86400000)
    : new Date(today.getTime() + 86400000);
  if (to <= from || to.getTime() - from.getTime() > 366 * 86400000)
    throw new HttpError(400, 'Choose an ordered date range of no more than 366 days');
  return { from, to };
}
export async function plantMetrics(plantIds: string[]) {
  const start = utcDay();
  const end = new Date(start.getTime() + 86400000);
  const [plants, readings] = await Promise.all([
    db.solarPlant.findMany({
      where: { id: { in: plantIds } },
      select: {
        id: true,
        readings: {
          orderBy: { timestamp: 'desc' },
          take: 1,
          select: { powerMW: true, timestamp: true },
        },
      },
    }),
    db.energyReading.findMany({
      where: {
        plantId: { in: plantIds },
        timestamp: { gt: start, lt: new Date(end.getTime() + 3600000) },
      },
    }),
  ]);
  const grouped = new Map<string, typeof readings>();
  for (const reading of readings) {
    const group = grouped.get(reading.plantId) ?? [];
    group.push(reading);
    grouped.set(reading.plantId, group);
  }
  return new Map(
    plants.map((plant) => [
      plant.id,
      {
        currentPowerMW: plant.readings[0] ? numeric(plant.readings[0].powerMW) : null,
        telemetryUpdatedAt: plant.readings[0]?.timestamp ?? null,
        todayEnergyMWh: aggregateEnergy(grouped.get(plant.id) ?? [], start, end).energyMWh,
      },
    ]),
  );
}
export async function performance(from: Date, to: Date, plantId?: string) {
  const plants = await db.solarPlant.findMany({
    where: plantId ? { id: plantId } : {},
    select: {
      id: true,
      name: true,
      capacityMWp: true,
      readings: { orderBy: { timestamp: 'desc' }, take: 1 },
    },
  });
  if (plantId && !plants.length) throw new HttpError(404, 'Plant not found');
  const readings = await db.energyReading.findMany({
    where: {
      ...(plantId ? { plantId } : {}),
      timestamp: { gt: from, lt: new Date(to.getTime() + 3600000) },
    },
    orderBy: { timestamp: 'asc' },
    include: { plant: { select: { name: true } } },
  });
  const totals = aggregateEnergy(readings, from, to);
  const daily: {
    date: string;
    energyMWh: number;
    consumptionMWh: number;
    expectedEnergyMWh: number | null;
  }[] = [];
  // Sum intervals crossing midnight in both bins, without duplicating energy.
  for (let day = from.getTime(); day < to.getTime(); day += 86400000) {
    daily.push({
      date: new Date(day).toISOString().slice(0, 10),
      ...aggregateEnergy(readings, new Date(day), new Date(Math.min(day + 86400000, to.getTime()))),
      expectedEnergyMWh: null,
    });
  }
  const power = new Map<string, number>();
  const perPlant = new Map<string, typeof readings>();
  for (const reading of readings) {
    const group = perPlant.get(reading.plantId) ?? [];
    group.push(reading);
    perPlant.set(reading.plantId, group);
    if (reading.timestamp < to) {
      const key = reading.timestamp.toISOString();
      power.set(key, (power.get(key) ?? 0) + numeric(reading.powerMW));
    }
  }
  const latest = plants.flatMap((plant) => plant.readings);
  const withIrradiance = latest.filter((reading) => reading.irradiance !== null);
  const withTemperature = latest.filter((reading) => reading.moduleTemperature !== null);
  return {
    ...totals,
    netEnergyMWh: round(totals.energyMWh - totals.consumptionMWh),
    currentPowerMW: latest.length
      ? round(latest.reduce((sum, reading) => sum + numeric(reading.powerMW), 0))
      : null,
    peakPowerMW: power.size ? Math.max(...power.values()) : null,
    irradiance: withIrradiance.length
      ? round(
          withIrradiance.reduce((sum, reading) => sum + numeric(reading.irradiance!), 0) /
            withIrradiance.length,
        )
      : null,
    moduleTemperature: withTemperature.length
      ? round(
          withTemperature.reduce((sum, reading) => sum + numeric(reading.moduleTemperature!), 0) /
            withTemperature.length,
        )
      : null,
    performanceRatio: null,
    expectedEnergyMWh: null,
    daily,
    power: [...power].map(([timestamp, powerMW]) => ({ timestamp, powerMW: round(powerMW) })),
    comparison: plants.map((plant) => ({
      id: plant.id,
      name: plant.name,
      energyMWh: aggregateEnergy(perPlant.get(plant.id) ?? [], from, to).energyMWh,
    })),
    readings: readings
      .filter((reading) => reading.timestamp < to)
      .slice(-500)
      .reverse(),
    source: 'SIMULATED',
  };
}
