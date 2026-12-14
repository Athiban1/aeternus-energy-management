import 'dotenv/config';
import { spawnSync } from 'node:child_process';
const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl || !/(^|_)test($|_)/i.test(new URL(testUrl).pathname.slice(1)))
  throw Error('TEST_DATABASE_URL must use a separate test database.');
if (
  process.env.DATABASE_URL &&
  new URL(testUrl).pathname === new URL(process.env.DATABASE_URL).pathname
)
  throw Error('Development and test databases must differ.');
const result = spawnSync(
  process.execPath,
  [
    'node_modules/prisma/build/index.js',
    'migrate',
    'deploy',
    '--config',
    'server/prisma.config.ts',
  ],
  { env: { ...process.env, DATABASE_URL: testUrl }, stdio: 'inherit' },
);
process.exit(result.status ?? 1);
