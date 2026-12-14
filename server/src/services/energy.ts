export interface IntervalReading {
  timestamp: Date;
  powerMW: number | { toNumber(): number };
  consumptionMW: number | { toNumber(): number };
  intervalMinutes: number;
}
export const numeric = (value: number | { toNumber(): number }) =>
  typeof value === 'number' ? value : value.toNumber();
export const round = (value: number) => Math.round(value * 100000) / 100000;
export function utcDay(value = new Date()) {
  return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
}

/** Each reading is mean power over the preceding interval, not instantaneous energy.
 * Clip intervals to the requested UTC window. Missing samples contribute no energy.
 */
export function aggregateEnergy(readings: IntervalReading[], from: Date, to: Date) {
  let energyMWh = 0;
  let consumptionMWh = 0;
  for (const reading of readings) {
    const end = reading.timestamp.getTime();
    const start = end - reading.intervalMinutes * 60000;
    const hours =
      Math.max(0, Math.min(end, to.getTime()) - Math.max(start, from.getTime())) / 3600000;
    energyMWh += numeric(reading.powerMW) * hours;
    consumptionMWh += numeric(reading.consumptionMW) * hours;
  }
  return { energyMWh: round(energyMWh), consumptionMWh: round(consumptionMWh) };
}
