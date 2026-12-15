import express, { type ErrorRequestHandler, Router } from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { db } from './config/database.js';
import { env } from './config/env.js';
import { authenticate, csrf } from './middleware/auth.js';
import { HttpError, id, ok } from './utils/http.js';
import { authRoutes } from './routes/auth.js';
import { plantRoutes } from './routes/plants.js';
import { assetRoutes, listAssets } from './routes/assets.js';
import { maintenanceRoutes, listMaintenance } from './routes/maintenance.js';
import { alertRoutes, listAlerts } from './routes/alerts.js';
import { userRoutes, updateProfile } from './routes/users.js';
import { monitoringRoutes } from './routes/monitoring.js';
import { reportRoutes } from './routes/reports.js';

export const app = express();
app.disable('x-powered-by');
if (env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(
  helmet({
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:', 'https://*.tile.openstreetmap.org'],
        'style-src': ["'self'", "'unsafe-inline'"],
        'script-src': ["'self'"],
        'connect-src': ["'self'"],
        'font-src': ["'self'", 'data:'],
        'upgrade-insecure-requests': env.NODE_ENV === 'production' ? [] : null,
      },
    },
  }),
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  const requestId = randomUUID();
  const start = performance.now();
  res.setHeader('X-Request-Id', requestId);
  res.on('finish', () => {
    if (env.NODE_ENV !== 'test')
      console.log(
        JSON.stringify({
          level: 'info',
          requestId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          durationMs: Math.round(performance.now() - start),
        }),
      );
  });
  next();
});
const api = Router();
api.get('/health', async (_req, res) => {
  try {
    await db.$queryRaw`SELECT 1`;
    ok(res, { status: 'healthy', database: 'connected', version: '1.0.0' });
  } catch {
    res.status(503).json({ success: false, message: 'Database is unavailable' });
  }
});
api.use(
  rateLimit({
    windowMs: 60000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please try again shortly.' },
  }),
);
api.use(csrf);
api.use('/auth', authRoutes);
api.use(authenticate);
api.use('/plants', plantRoutes);
api.get('/plants/:id/assets', (req, res) => listAssets(req, res, id(req)));
api.get('/plants/:id/maintenance', (req, res) => listMaintenance(req, res, id(req)));
api.get('/plants/:id/alerts', (req, res) => listAlerts(req, res, id(req)));
api.use('/assets', assetRoutes);
api.use('/maintenance', maintenanceRoutes);
api.use('/alerts', alertRoutes);
api.use('/users', userRoutes);
api.patch('/profile', updateProfile);
api.use(monitoringRoutes);
api.use('/reports', reportRoutes);
app.use('/api/v1', api);
app.use('/api', api);
app.use('/api', (_req, _res, next) => next(new HttpError(404, 'API endpoint not found')));
const clientCandidates = [
  new URL('../../client/dist', import.meta.url),
  new URL('../../../client/dist', import.meta.url),
];
const clientDist = clientCandidates
  .map((candidate) => fileURLToPath(candidate))
  .find((candidate) => existsSync(path.join(candidate, 'index.html')));
if (env.NODE_ENV === 'production' && clientDist) {
  app.use(express.static(clientDist, { maxAge: '1h' }));
  app.get('/{*path}', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}
app.use((_req, _res, next) => next(new HttpError(404, 'Endpoint not found')));
const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
  if (error instanceof ZodError) {
    res
      .status(400)
      .json({
        success: false,
        message: 'Validation failed',
        errors: error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ success: false, message: error.message });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped: Record<string, [number, string]> = {
      P2002: [409, 'A record with this unique value already exists'],
      P2003: [409, 'This record has related assets or historical records and cannot be deleted'],
      P2025: [404, 'Record not found'],
      P2034: [409, 'A concurrent update occurred. Please retry'],
    };
    const detail = mapped[error.code];
    if (detail) {
      res.status(detail[0]).json({ success: false, message: detail[1] });
      return;
    }
  }
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ success: false, message: 'Invalid JSON request body' });
    return;
  }
  console.error(
    JSON.stringify({
      level: 'error',
      message: error instanceof Error ? error.name : 'UnknownError',
    }),
  );
  res.status(500).json({ success: false, message: 'An unexpected server error occurred' });
};
app.use(errorHandler);
