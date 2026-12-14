import { z } from 'zod';
export const plantStatuses = [
  'OPERATIONAL',
  'MAINTENANCE',
  'OFFLINE',
  'UNDER_CONSTRUCTION',
] as const;
export const assetTypes = [
  'SOLAR_PANEL',
  'INVERTER',
  'BATTERY_STORAGE',
  'MONITORING_DEVICE',
  'TRANSFORMER',
  'ENERGY_METER',
] as const;
export const assetStatuses = ['OPERATIONAL', 'UNDER_MAINTENANCE', 'FAULTY', 'OFFLINE'] as const;
export const maintenanceTypes = ['PREVENTIVE', 'CORRECTIVE', 'INSPECTION'] as const;
export const maintenanceStatuses = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;
export const alertStatuses = ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'] as const;
export const severities = ['INFO', 'WARNING', 'CRITICAL'] as const;
const text = (max: number) => z.string().trim().min(1).max(max);
const date = z.union([z.iso.date(), z.iso.datetime({ offset: true })]).pipe(z.coerce.date());
export const plantSchema = z.object({
  name: text(150),
  plantCode: text(40).regex(/^[A-Za-z0-9_-]+$/),
  description: z.string().max(10000).default(''),
  location: text(150),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  capacityMWp: z.number().positive().max(100000),
  commissionedDate: date.nullable().optional(),
  status: z.enum(plantStatuses),
});
export const assetSchema = z.object({
  plantId: text(36),
  name: text(150),
  serialNumber: text(100),
  type: z.enum(assetTypes),
  status: z.enum(assetStatuses),
  location: text(150),
  installationDate: date.nullable().optional(),
  manufacturer: z.string().max(100).default(''),
  model: z.string().max(100).default(''),
  specifications: z.string().max(10000).default(''),
  imageUrl: z
    .string()
    .max(500)
    .regex(/^\/(?!\/)[^\s]*$/)
    .nullable()
    .optional(),
  lastActivity: date.nullable().optional(),
});
export const maintenanceSchema = z.object({
  plantId: text(36),
  assetId: text(36).nullable().optional(),
  title: text(180),
  type: z.enum(maintenanceTypes),
  technician: text(120),
  scheduledDate: date,
  completedDate: date.nullable().optional(),
  status: z.enum(maintenanceStatuses).default('SCHEDULED'),
  notes: z.string().max(10000).default(''),
});
export const alertSchema = z.object({
  plantId: text(36),
  assetId: text(36).nullable().optional(),
  title: text(180),
  description: z.string().max(10000),
  severity: z.enum(severities),
});
export const userSchema = z.object({
  name: text(120),
  email: z
    .email()
    .max(191)
    .transform((email) => email.toLowerCase()),
  password: z.string().min(12).max(72),
  role: z.enum(['ADMIN', 'VIEWER']),
});
export const preferencesSchema = z.object({
  compact: z.boolean().optional(),
  preferredTheme: z.enum(['light']).optional(),
  preferredTimeRange: z.union([z.literal(1), z.literal(7), z.literal(30)]).optional(),
});
export const telemetrySchema = z.object({
  plantId: text(36),
  timestamp: date.refine(
    (value) => value.getTime() <= Date.now() + 60000,
    'Timestamp cannot be in the future',
  ),
  powerMW: z.number().min(0).max(100000),
  consumptionMW: z.number().min(0).max(100000),
  intervalMinutes: z.number().int().min(1).max(60),
  irradiance: z.number().min(0).max(2000).nullable().optional(),
  moduleTemperature: z.number().min(-60).max(150).nullable().optional(),
  source: z.literal('SIMULATED').default('SIMULATED'),
});
