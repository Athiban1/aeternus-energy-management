export interface User {
  id: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'VIEWER';
  preferences?: { compact: boolean };
  createdAt: string;
}
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
export interface Result<T> {
  success: boolean;
  data: T;
  pagination?: Pagination;
}
export interface Plant {
  id: string;
  plantCode: string;
  name: string;
  description: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  capacityMWp: number;
  commissionedDate: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  currentPowerMW: number | null;
  todayEnergyMWh: number;
}
export interface Asset {
  id: string;
  plantId: string;
  name: string;
  serialNumber: string;
  type: string;
  status: string;
  location: string;
  installationDate: string;
  manufacturer: string;
  model: string;
  specifications: string;
  imageUrl: string | null;
  lastActivity: string | null;
  createdAt: string;
  updatedAt: string;
  plant: { id: string; name: string };
  maintenanceRecords?: Maintenance[];
}
export interface Maintenance {
  id: string;
  plantId: string;
  assetId: string | null;
  title: string;
  type: string;
  technician: string;
  scheduledDate: string;
  completedDate: string | null;
  status: string;
  notes: string;
  plant: { id: string; name: string };
  asset: { id: string; name: string } | null;
}
export interface Alert {
  id: string;
  plantId: string;
  assetId: string | null;
  title: string;
  description: string;
  severity: string;
  status: string;
  createdAt: string;
  plant: { id: string; name: string };
  asset: { id: string; name: string } | null;
}
export interface Reading {
  id: string;
  timestamp: string;
  powerMW: number;
  irradiance: number | null;
  moduleTemperature: number | null;
  consumptionMW: number;
  intervalMinutes: number;
  plant: { name: string };
}
export interface Performance {
  energyMWh: number;
  consumptionMWh: number;
  netEnergyMWh: number;
  currentPowerMW: number;
  peakPowerMW: number;
  irradiance: number | null;
  moduleTemperature: number | null;
  performanceRatio: number | null;
  expectedEnergyMWh: number | null;
  daily: {
    date: string;
    energyMWh: number;
    consumptionMWh: number;
    expectedEnergyMWh: number | null;
  }[];
  power: { timestamp: string; powerMW: number }[];
  comparison: { id: string; name: string; energyMWh: number }[];
  readings: Reading[];
  source: string;
}
export interface Dashboard {
  totalPlants: number;
  capacityMWp: number;
  currentPowerMW: number;
  todayEnergyMWh: number;
  operationalPlants: number;
  offlinePlants: number;
  maintenanceAssets: number;
  criticalAlerts: number;
  unreadAlerts: number;
  statusDistribution: { name: string; value: number }[];
  dailyPower: { timestamp: string; powerMW: number }[];
  weeklyEnergy: { date: string; energyMWh: number }[];
  plantComparison: { id: string; name: string; energyMWh: number }[];
  recentAlerts: Alert[];
  recentMaintenance: Maintenance[];
}
