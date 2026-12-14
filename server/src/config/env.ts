import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { z } from 'zod';

// Source and compiled builds have different depths; never depend on process.cwd().
const candidates = [
  new URL('../../../.env', import.meta.url),
  new URL('../../../../.env', import.meta.url),
];
const envFile = candidates.find((candidate) => existsSync(fileURLToPath(candidate)));
if (envFile) config({ path: fileURLToPath(envFile), quiet: true });
const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z
    .string()
    .url()
    .refine((value) => value.startsWith('mysql://'), 'Must be a MySQL connection URL'),
  JWT_SECRET: z.string().min(32),
  APP_URL: z.string().url().default('http://localhost:5173'),
});
const parsed = schema.safeParse(process.env);
if (!parsed.success)
  throw new Error(
    `Invalid environment: ${parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`,
  );
export const env = parsed.data;
