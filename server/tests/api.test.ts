import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

// Integration tests NEVER fall back to DATABASE_URL. Both names must differ.
const testUrl = process.env.TEST_DATABASE_URL;
if (testUrl) {
  const url = new URL(testUrl);
  const databaseName = url.pathname.slice(1);
  if (!/(^|_)test($|_)/i.test(databaseName))
    throw new Error('TEST_DATABASE_URL database name must contain a separate "test" segment.');
  if (process.env.DATABASE_URL && new URL(process.env.DATABASE_URL).pathname === url.pathname)
    throw new Error('Test and application database names must differ.');
  process.env.DATABASE_URL = testUrl;
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'integration-test-secret-at-least-32-characters';
  process.env.APP_URL = 'http://localhost:5173';
}
describe.skipIf(!testUrl)('MySQL API integration', () => {
  let app: Awaited<typeof import('../src/app.js')>['app'];
  let db: Awaited<typeof import('../src/config/database.js')>['db'];
  let admin: ReturnType<typeof request.agent>;
  let viewer: ReturnType<typeof request.agent>;
  let plantId: string;
  let assetId: string;
  let maintenanceId: string;
  let alertId: string;
  const mutation = { 'X-Requested-With': 'XMLHttpRequest', Origin: 'http://localhost:5173' };
  beforeAll(async () => {
    ({ app } = await import('../src/app.js'));
    ({ db } = await import('../src/config/database.js'));
    await db.alert.deleteMany();
    await db.maintenanceLog.deleteMany();
    await db.energyReading.deleteMany();
    await db.asset.deleteMany();
    await db.solarPlant.deleteMany();
    await db.userPreference.deleteMany();
    await db.user.deleteMany();
    const passwordHash = await bcrypt.hash('Test-password-123!', 10);
    await db.user.createMany({
      data: [
        {
          id: 'test-admin',
          name: 'Test Admin',
          email: 'admin@test.local',
          passwordHash,
          role: 'ADMIN',
        },
        {
          id: 'test-viewer',
          name: 'Test Viewer',
          email: 'viewer@test.local',
          passwordHash,
          role: 'VIEWER',
        },
      ],
    });
    admin = request.agent(app);
    viewer = request.agent(app);
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  it('requires authentication and rejects invalid credentials', async () => {
    expect((await request(app).get('/api/plants')).status).toBe(401);
    expect(
      (
        await admin
          .post('/api/auth/login')
          .set(mutation)
          .send({ email: 'admin@test.local', password: 'wrong' })
      ).status,
    ).toBe(401);
  });
  it('logs in with an HttpOnly cookie without exposing password hashes', async () => {
    const result = await admin
      .post('/api/auth/login')
      .set(mutation)
      .send({ email: 'admin@test.local', password: 'Test-password-123!' });
    expect(result.status).toBe(200);
    expect(result.headers['set-cookie']?.[0]).toContain('HttpOnly');
    expect(result.body.data.passwordHash).toBeUndefined();
    expect((await admin.get('/api/auth/me')).body.data.role).toBe('ADMIN');
    await viewer
      .post('/api/auth/login')
      .set(mutation)
      .send({ email: 'viewer@test.local', password: 'Test-password-123!' });
  });
  it('enforces roles and CSRF on writes', async () => {
    expect((await viewer.post('/api/plants').set(mutation).send({})).status).toBe(403);
    expect((await admin.post('/api/plants').send({})).status).toBe(403);
    expect(
      (
        await admin
          .post('/api/plants')
          .set({ ...mutation, Origin: 'https://evil.test' })
          .send({})
      ).status,
    ).toBe(403);
  });
  it('validates and creates a searchable plant with server pagination', async () => {
    expect((await admin.post('/api/plants').set(mutation).send({ name: 'Invalid' })).status).toBe(
      400,
    );
    const response = await admin
      .post('/api/plants')
      .set(mutation)
      .send({
        name: 'Integration Ridge',
        plantCode: 'INT-001',
        description: 'Test plant',
        location: 'Jaipur',
        latitude: 26.91,
        longitude: 75.78,
        capacityMWp: 50,
        commissionedDate: '2022-03-15',
        status: 'OPERATIONAL',
      });
    expect(response.status).toBe(201);
    plantId = response.body.data.id;
    const list = await admin.get('/api/plants?q=integration&limit=1&page=1');
    expect(list.body.pagination.total).toBe(1);
    expect(list.body.data[0].id).toBe(plantId);
  });
  it('creates assets and rejects invalid relationships', async () => {
    const asset = {
      plantId,
      name: 'Inverter Test',
      serialNumber: 'INT-SERIAL',
      type: 'INVERTER',
      status: 'OPERATIONAL',
      location: 'Block A',
      installationDate: '2022-03-15',
      manufacturer: 'Demo',
      model: 'X',
      specifications: '100 kW',
    };
    expect(
      (
        await admin
          .post('/api/assets')
          .set(mutation)
          .send({ ...asset, plantId: 'missing' })
      ).status,
    ).toBe(400);
    const response = await admin.post('/api/assets').set(mutation).send(asset);
    expect(response.status).toBe(201);
    assetId = response.body.data.id;
    expect((await admin.get(`/api/assets?plantId=${plantId}`)).body.data).toHaveLength(1);
  });
  it('persists maintenance completion and alert transitions', async () => {
    const maintenance = await admin
      .post('/api/maintenance')
      .set(mutation)
      .send({
        plantId,
        assetId,
        title: 'Inspect inverter',
        type: 'INSPECTION',
        technician: 'Engineer',
        scheduledDate: '2026-01-01',
        status: 'SCHEDULED',
        notes: 'Test',
      });
    expect(maintenance.status).toBe(201);
    maintenanceId = maintenance.body.data.id;
    const updated = await admin
      .patch(`/api/maintenance/${maintenanceId}`)
      .set(mutation)
      .send({ status: 'COMPLETED' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.completedDate).toBeTruthy();
    const alert = await admin
      .post('/api/alerts')
      .set(mutation)
      .send({
        plantId,
        assetId,
        title: 'High temperature',
        description: 'Inspect',
        severity: 'CRITICAL',
      });
    expect(alert.status).toBe(201);
    alertId = alert.body.data.id;
    expect(
      (await admin.patch(`/api/alerts/${alertId}/acknowledge`).set(mutation).send({})).body.data
        .status,
    ).toBe('ACKNOWLEDGED');
    expect(
      (await admin.patch(`/api/alerts/${alertId}/resolve`).set(mutation).send({})).body.data.status,
    ).toBe('RESOLVED');
  });
  it('calculates database-backed dashboard metrics and exports escaped CSV', async () => {
    const now = new Date();
    now.setUTCHours(1, 0, 0, 0);
    await db.energyReading.create({
      data: {
        plantId,
        timestamp: now,
        powerMW: 12,
        consumptionMW: 4,
        intervalMinutes: 60,
        source: 'SIMULATED',
      },
    });
    const result = await admin.get('/api/dashboard');
    expect(result.status).toBe(200);
    expect(result.body.data.totalPlants).toBe(1);
    expect(result.body.data.capacityMWp).toBe(50);
    expect(result.body.data.todayEnergyMWh).toBe(12);
    const csv = await admin.get('/api/reports/plants');
    expect(csv.status).toBe(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text).toContain('Integration Ridge');
  });
  it('protects historical plant records and the last administrator', async () => {
    expect((await admin.delete(`/api/plants/${plantId}`).set(mutation)).status).toBe(409);
    expect(
      (await admin.patch('/api/users/test-admin').set(mutation).send({ role: 'VIEWER' })).status,
    ).toBe(409);
  });
  it('rejects duplicate plant codes and serial numbers', async () => {
    expect(
      (
        await admin
          .post('/api/plants')
          .set(mutation)
          .send({
            name: 'Duplicate',
            plantCode: 'INT-001',
            location: 'Jaipur',
            capacityMWp: 2,
            status: 'OPERATIONAL',
          })
      ).status,
    ).toBe(409);
    expect(
      (
        await admin
          .post('/api/assets')
          .set(mutation)
          .send({
            plantId,
            name: 'Duplicate',
            serialNumber: 'INT-SERIAL',
            type: 'INVERTER',
            status: 'OPERATIONAL',
            location: 'A',
          })
      ).status,
    ).toBe(409);
    expect((await admin.delete('/api/users/test-admin').set(mutation)).status).toBe(409);
  });
  it('rejects cross-plant maintenance and alerts and moving assets with history', async () => {
    const other = await db.solarPlant.create({
      data: {
        name: 'Other plant',
        plantCode: 'INT-002',
        location: 'Delhi',
        description: '',
        capacityMWp: 10,
      },
    });
    const maintenance = {
      plantId: other.id,
      assetId,
      title: 'Invalid relationship',
      type: 'INSPECTION',
      technician: 'Engineer',
      scheduledDate: '2026-01-01',
    };
    expect((await admin.post('/api/maintenance').set(mutation).send(maintenance)).status).toBe(400);
    expect(
      (
        await admin
          .patch(`/api/maintenance/${maintenanceId}`)
          .set(mutation)
          .send({ plantId: other.id })
      ).status,
    ).toBe(400);
    expect(
      (
        await admin
          .post('/api/alerts')
          .set(mutation)
          .send({
            plantId: other.id,
            assetId,
            title: 'Invalid relationship',
            description: '',
            severity: 'WARNING',
          })
      ).status,
    ).toBe(400);
    expect(
      (await admin.patch(`/api/assets/${assetId}`).set(mutation).send({ plantId: other.id }))
        .status,
    ).toBe(409);
    expect((await admin.delete(`/api/plants/${other.id}`).set(mutation)).status).toBe(200);
  });
  it('rejects malformed filters and pagination', async () => {
    for (const path of [
      '/plants?page=-1',
      '/plants?limit=101',
      '/plants?status=UNKNOWN',
      '/plants?status=OPERATIONAL&status=OFFLINE',
      '/performance?days=2',
      '/performance?from=2026-02-30',
      '/performance?from=2026-12-02&to=2026-12-01',
    ]) {
      expect((await admin.get(`/api${path}`)).status, path).toBe(400);
    }
  });
  it('rejects impossible calendar dates instead of silently normalizing them', async () => {
    expect(
      (
        await admin
          .patch(`/api/plants/${plantId}`)
          .set(mutation)
          .send({ commissionedDate: '2026-02-30' })
      ).status,
    ).toBe(400);
  });
  it('integrates interval energy across midnight consistently in API and CSV reports', async () => {
    await db.energyReading.createMany({
      data: [
        {
          plantId,
          timestamp: new Date('2025-02-02T00:30:00Z'),
          powerMW: 12,
          consumptionMW: 4,
          intervalMinutes: 60,
        },
        {
          plantId,
          timestamp: new Date('2025-02-02T01:00:00Z'),
          powerMW: 20,
          consumptionMW: 6,
          intervalMinutes: 30,
        },
        {
          plantId,
          timestamp: new Date('2025-02-03T00:30:00Z'),
          powerMW: 10,
          consumptionMW: 2,
          intervalMinutes: 60,
        },
      ],
    });
    const result = await admin.get(
      `/api/performance?plantId=${plantId}&from=2025-02-02&to=2025-02-02`,
    );
    expect(result.status).toBe(200);
    expect(result.body.data.energyMWh).toBe(21);
    expect(result.body.data.consumptionMWh).toBe(6);
    expect(result.body.data.daily[0].energyMWh).toBe(21);
    const csv = await admin.get(
      `/api/reports/generation?plantId=${plantId}&from=2025-02-02&to=2025-02-02`,
    );
    expect(csv.status).toBe(200);
    const energy = csv.text
      .trim()
      .split(String.fromCharCode(13, 10))
      .slice(1)
      .reduce((sum, row) => sum + Number(row.split(',')[4]!.replaceAll('"', '')), 0);
    expect(energy).toBe(21);
  });
  it('neutralizes CSV formulas and quotes embedded delimiters', async () => {
    await db.solarPlant.update({ where: { id: plantId }, data: { name: '=SUM(1,2) "demo"' } });
    const csv = await admin.get('/api/reports/plants');
    expect(csv.text).toContain(String.fromCharCode(34, 39) + '=SUM(1,2) ""demo"""');
  });
  it('exposes public health and clears the session on logout', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.data.database).toBe('connected');
    expect((await admin.post('/api/auth/logout').set(mutation)).status).toBe(200);
    expect((await admin.get('/api/auth/me')).status).toBe(401);
  });
});
