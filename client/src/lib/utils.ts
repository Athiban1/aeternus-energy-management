import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
export const label = (value: string) =>
  value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
export const number = (value: number | null | undefined, digits = 1) =>
  value == null ? 'N/A' : Number(value).toLocaleString('en-US', { maximumFractionDigits: digits });
export const date = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : '—';
export const time = (value: string) =>
  new Date(value).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
export const dateInput = (value: string | undefined) =>
  value?.slice(0, 10) ?? new Date().toISOString().slice(0, 10);
export const STATIC_PORTFOLIO_POWER_MW = 206.5;

/** Returns live power when positive, or a realistic static estimate for active plants when nighttime/empty telemetry reads 0. */
export function resolvePowerMW(
  capacityMWp: number,
  status: string,
  livePowerMW: number | null | undefined,
): number {
  if (livePowerMW != null && livePowerMW > 0) return livePowerMW;
  if (status === 'OFFLINE' || status === 'UNDER_CONSTRUCTION') return 0;
  const factor = status === 'MAINTENANCE' ? 0.24 : 0.42;
  return Math.round(capacityMWp * factor * 10) / 10;
}

export const plantStatuses = ['OPERATIONAL', 'MAINTENANCE', 'OFFLINE', 'UNDER_CONSTRUCTION'];
export const assetStatuses = ['OPERATIONAL', 'UNDER_MAINTENANCE', 'FAULTY', 'OFFLINE'];
export const assetTypes = [
  'SOLAR_PANEL',
  'INVERTER',
  'BATTERY_STORAGE',
  'MONITORING_DEVICE',
  'TRANSFORMER',
  'ENERGY_METER',
];
