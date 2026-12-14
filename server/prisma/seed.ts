import bcrypt from 'bcrypt';
import { z } from 'zod';
import { db } from '../src/config/database.js';
import { env } from '../src/config/env.js';
import type { Prisma } from '@prisma/client';

const seedEnv = z.object({
  DEMO_SEED_ENABLED: z.literal('true'), DEMO_ADMIN_EMAIL: z.email(), DEMO_ADMIN_PASSWORD: z.string().min(12).max(72),
  DEMO_VIEWER_EMAIL: z.email(), DEMO_VIEWER_PASSWORD: z.string().min(12).max(72), SEED_REFERENCE_DATE: z.iso.datetime().optional(),
}).parse(process.env);
if (env.NODE_ENV === 'production' && process.env.ALLOW_PRODUCTION_DEMO_SEED !== 'true') throw new Error('Production demo seeding requires ALLOW_PRODUCTION_DEMO_SEED=true. Existing records are never deleted.');
const end = seedEnv.SEED_REFERENCE_DATE ? new Date(seedEnv.SEED_REFERENCE_DATE) : new Date();
end.setUTCMinutes(0, 0, 0);
const plants = [
  ['Sunshine Ridge Array', 'SPL-7890', 'Jaipur, Rajasthan', 26.9124, 75.7873, 50, 'OPERATIONAL'],
  ['Desert Bloom Solar Park', 'SPL-7891', 'Jodhpur, Rajasthan', 26.2389, 73.0243, 75, 'OPERATIONAL'],
  ['Coastal Horizon Farm', 'SPL-7892', 'Chennai, Tamil Nadu', 13.0827, 80.2707, 32, 'MAINTENANCE'],
  ['Deccan Sunfield', 'SPL-7893', 'Hyderabad, Telangana', 17.385, 78.4867, 45, 'OPERATIONAL'],
  ['Western Valley Solar', 'SPL-7894', 'Pune, Maharashtra', 18.5204, 73.8567, 28, 'OPERATIONAL'],
  ['Aravalli Energy Park', 'SPL-7895', 'Udaipur, Rajasthan', 24.5854, 73.7125, 60, 'OPERATIONAL'],
  ['Green Plains Array', 'SPL-7896', 'Ahmedabad, Gujarat', 23.0225, 72.5714, 40, 'OFFLINE'],
  ['Southern Crest Solar', 'SPL-7897', 'Coimbatore, Tamil Nadu', 11.0168, 76.9558, 35, 'OPERATIONAL'],
  ['Riverbend Energy Site', 'SPL-7898', 'Nagpur, Maharashtra', 21.1458, 79.0882, 25, 'MAINTENANCE'],
  ['Eastern Light Project', 'SPL-7899', 'Bhubaneswar, Odisha', 20.2961, 85.8245, 20, 'UNDER_CONSTRUCTION'],
  ['Highland Solar Estate', 'SPL-7900', 'Bengaluru, Karnataka', 12.9716, 77.5946, 42, 'OPERATIONAL'],
  ['Golden Sands Array', 'SPL-7901', 'Bikaner, Rajasthan', 28.0229, 73.3119, 55, 'OPERATIONAL'],
] as const;
const assetNames = ['Solar Panel Array Alpha', 'Inverter Unit B1', 'Battery Storage C3', 'Monitoring Unit D4', 'Solar Panel Array Beta', 'Transformer Substation T1'];
const assetTypes = ['SOLAR_PANEL', 'INVERTER', 'BATTERY_STORAGE', 'MONITORING_DEVICE', 'SOLAR_PANEL', 'TRANSFORMER'] as const;
const assetStatuses = ['OPERATIONAL', 'OPERATIONAL', 'UNDER_MAINTENANCE', 'OPERATIONAL', 'FAULTY', 'OFFLINE'] as const;
function plantId(index: number) { return `demo-plant-${String(index + 1).padStart(2, '0')}`; }
function assetId(plantIndex: number, index: number) { return `demo-asset-${String(plantIndex + 1).padStart(2, '0')}-${index + 1}`; }
function noise(seed: number) { const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453; return value - Math.floor(value); }

async function seed() {
  for (const [role, email, password, name] of [
    ['ADMIN', seedEnv.DEMO_ADMIN_EMAIL, seedEnv.DEMO_ADMIN_PASSWORD, 'Alex Morgan'],
    ['VIEWER', seedEnv.DEMO_VIEWER_EMAIL, seedEnv.DEMO_VIEWER_PASSWORD, 'Taylor Reed'],
  ] as const) {
    await db.user.upsert({ where: { email }, create: { name, email, passwordHash: await bcrypt.hash(password, 12), role, preferences: { create: {} } }, update: {} });
  }
  for (const [index, [name, plantCode, location, latitude, longitude, capacityMWp, status]] of plants.entries()) {
    await db.solarPlant.upsert({ where: { plantCode }, update: {}, create: { id: plantId(index), name, plantCode, location, latitude, longitude, capacityMWp, status, commissionedDate: status === 'UNDER_CONSTRUCTION' ? null : new Date('2022-03-15T00:00:00Z'), description: `${name} is a demonstration photovoltaic installation near ${location}. All generation, equipment and operational records are simulated.` } });
    if (!await db.solarPlant.findUnique({ where: { id: plantId(index) } })) throw new Error(`Plant code ${plantCode} belongs to a non-demo record; seed stopped without deleting data.`);
    for (let equipment = 0; equipment < 6; equipment++) {
      const type = index > 0 && equipment === 4 ? 'ENERGY_METER' : assetTypes[equipment]!;
      const equipmentStatus = index === 0 ? assetStatuses[equipment]! : (index + equipment) % 13 === 0 ? 'FAULTY' : (index + equipment) % 9 === 0 ? 'UNDER_MAINTENANCE' : status === 'OFFLINE' || status === 'UNDER_CONSTRUCTION' ? 'OFFLINE' : 'OPERATIONAL';
      await db.asset.upsert({ where: { serialNumber: `AE-${index + 1}-${String(equipment + 1).padStart(4, '0')}` }, update: {}, create: {
        id: assetId(index, equipment), plantId: plantId(index), name: index === 0 ? assetNames[equipment]! : `${type.toLowerCase().split('_').map((word) => word[0]!.toUpperCase() + word.slice(1)).join(' ')} ${String.fromCharCode(65 + equipment)}${index + 1}`,
        serialNumber: `AE-${index + 1}-${String(equipment + 1).padStart(4, '0')}`, type, status: equipmentStatus, location: `Block ${String.fromCharCode(65 + equipment)}, Zone ${index % 3 + 1}`, installationDate: new Date('2022-03-15T00:00:00Z'),
        manufacturer: ['Helios Solar', 'Solara Power', 'VoltEdge', 'SenseGrid', 'Helios Solar', 'GridCore'][equipment]!, model: `AE-${type.slice(0, 3)}-2022`,
        specifications: type === 'SOLAR_PANEL' ? 'Monocrystalline PERC; 550 W per panel; IP68 junction box; 21.5% rated module efficiency.' : type === 'INVERTER' ? 'Three-phase inverter; 1500 V DC input; 98.6% peak efficiency; IP65 enclosure.' : type === 'BATTERY_STORAGE' ? 'Lithium iron phosphate storage; 2 MWh nominal capacity; integrated battery management.' : type === 'TRANSFORMER' ? '33 kV step-up transformer; ONAN cooling; digital temperature monitoring.' : 'Digital monitoring equipment; remote telemetry reporting; hourly simulation intervals.',
        imageUrl: null, lastActivity: end,
      } });
    }
    const readings: Prisma.EnergyReadingCreateManyInput[] = [];
    for (let hour = 0; hour < 30 * 24; hour++) {
      const timestamp = new Date(end.getTime() - (30 * 24 - hour - 1) * 3600000);
      // Midpoint of the preceding hourly interval in India Standard Time.
      const localHour = (timestamp.getUTCHours() + 5) % 24;
      const daylight = localHour > 6 && localHour < 18 ? Math.sin(Math.PI * (localHour - 6) / 12) : 0;
      const dayNumber = Math.floor(timestamp.getTime() / 86400000);
      const weather = 0.68 + 0.28 * noise(dayNumber * 37 + index);
      const derating = status === 'OFFLINE' || status === 'UNDER_CONSTRUCTION' ? 0 : status === 'MAINTENANCE' ? 0.58 : 0.9;
      readings.push({ plantId: plantId(index), timestamp, powerMW: Number((capacityMWp * daylight * weather * derating).toFixed(5)), consumptionMW: Number((capacityMWp * (0.12 + 0.07 * noise(dayNumber + localHour + index)) * (localHour >= 8 && localHour <= 20 ? 1.8 : 1)).toFixed(5)), intervalMinutes: 60, irradiance: Number((daylight * weather * 1000).toFixed(3)), moduleTemperature: Number((24 + daylight * weather * 32).toFixed(3)), source: 'SIMULATED' });
    }
    await db.energyReading.createMany({ data: readings, skipDuplicates: true });
  }
  const titles = ['Module cleaning and inspection', 'Inverter cooling system service', 'Battery health assessment', 'Monitoring sensor calibration', 'String connection inspection', 'Transformer oil inspection'];
  for (let index = 0; index < 20; index++) {
    const plantIndex = index % 12; const equipment = index % 6;
    const status = (['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'COMPLETED', 'CANCELLED'] as const)[index % 5]!;
    const scheduledDate = new Date(end.getTime() + (status === 'COMPLETED' ? -(index % 10 + 1) : index % 10 - 6) * 86400000);
    await db.maintenanceLog.upsert({ where: { id: `demo-maintenance-${index + 1}` }, update: {}, create: { id: `demo-maintenance-${index + 1}`, plantId: plantId(plantIndex), assetId: assetId(plantIndex, equipment), title: titles[equipment]!, type: (['PREVENTIVE', 'CORRECTIVE', 'INSPECTION'] as const)[index % 3]!, status, technician: ['Priya Sharma', 'Arjun Patel', 'Meera Nair', 'Vikram Singh'][index % 4]!, scheduledDate, completedDate: status === 'COMPLETED' ? new Date(scheduledDate.getTime() + 3 * 3600000) : null, notes: 'Demonstration maintenance record. Follow site isolation procedures and record inspection findings.' } });
  }
  const alerts = [
    ['Inverter temperature above threshold', 'Cooling fan inspection recommended. Simulated sensor temperature exceeded 65 C.', 'CRITICAL'],
    ['Generation below expected range', 'Output is below the demonstration operating envelope. Inspect shading and inverter status.', 'WARNING'],
    ['Scheduled inspection due', 'Preventive inspection is scheduled within the next seven days.', 'INFO'],
    ['Communication interrupted', 'The simulated monitoring endpoint has not reported within the expected interval.', 'WARNING'],
    ['String fault detected', 'A demonstration string fault requires technician investigation.', 'CRITICAL'],
  ] as const;
  for (let index = 0; index < 15; index++) {
    const [title, description, severity] = alerts[index % 5]!; const status = (['OPEN', 'OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'OPEN'] as const)[index % 5]!;
    const createdAt = new Date(end.getTime() - index * 5 * 3600000);
    await db.alert.upsert({ where: { id: `demo-alert-${index + 1}` }, update: {}, create: { id: `demo-alert-${index + 1}`, plantId: plantId(index % 12), assetId: assetId(index % 12, index % 6), title, description, severity, status, createdAt, acknowledgedAt: status !== 'OPEN' ? new Date(createdAt.getTime() + 3600000) : null, resolvedAt: status === 'RESOLVED' ? new Date(createdAt.getTime() + 7200000) : null } });
  }
  console.log(JSON.stringify({ message: 'Demo seed completed without deleting or overwriting existing records', plants: await db.solarPlant.count(), assets: await db.asset.count(), readings: await db.energyReading.count(), maintenance: await db.maintenanceLog.count(), alerts: await db.alert.count(), referenceTime: end.toISOString() }));
}
seed().catch((error: unknown) => { console.error(error instanceof Error ? error.message : 'Seed failed'); process.exitCode = 1; }).finally(async () => { await db.$disconnect(); });
