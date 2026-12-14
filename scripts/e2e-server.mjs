import 'dotenv/config';
import { spawn, spawnSync } from 'node:child_process';
const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl || !/(^|_)test($|_)/i.test(new URL(testUrl).pathname.slice(1)))
  throw Error('A separately named TEST_DATABASE_URL is required.');
if (new URL(testUrl).pathname === new URL(process.env.DATABASE_URL).pathname)
  throw Error('Test and development database names must differ.');
const env = {
  ...process.env,
  DATABASE_URL: testUrl,
  NODE_ENV: 'test',
  PORT: '3005',
  APP_URL: 'http://127.0.0.1:5180',
  DEMO_SEED_ENABLED: 'true',
  DEMO_ADMIN_EMAIL: 'admin@browser.test',
  DEMO_ADMIN_PASSWORD: 'Browser-test-password-123!',
  DEMO_VIEWER_EMAIL: 'viewer@browser.test',
  DEMO_VIEWER_PASSWORD: 'Browser-viewer-password-123!',
};
const migrated = spawnSync(
  process.execPath,
  [
    'node_modules/prisma/build/index.js',
    'migrate',
    'deploy',
    '--config',
    'server/prisma.config.ts',
  ],
  { env, stdio: 'inherit' },
);
if (migrated.status !== 0) process.exit(1);
const seeded = spawnSync(process.execPath, ['--import', 'tsx', 'server/prisma/seed.ts'], {
  env,
  stdio: 'inherit',
});
if (seeded.status !== 0) process.exit(1);
const server = spawn(process.execPath, ['--import', 'tsx', 'server/src/server.ts'], {
  env,
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => {
    server.kill();
    process.exit(0);
  });
server.on('exit', (code) => process.exit(code ?? 1));
