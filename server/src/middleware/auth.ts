import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/database.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/http.js';

declare module 'express-serve-static-core' {
  interface Request {
    user?: { id: string; role: 'ADMIN' | 'VIEWER' };
  }
}
export const cookieName = 'aeternus_session';
export const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies[cookieName] as string | undefined;
  if (!token) throw new HttpError(401, 'Please sign in to continue');
  let subject: string;
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'aeternus-energy',
      audience: 'aeternus-web',
    });
    if (typeof payload === 'string' || !payload.sub) throw new Error('Invalid token');
    subject = payload.sub;
  } catch {
    throw new HttpError(401, 'Your session has expired. Please sign in again');
  }
  const user = await db.user.findUnique({
    where: { id: subject },
    select: { id: true, role: true },
  });
  if (!user) throw new HttpError(401, 'Your account is no longer available');
  req.user = user;
  next();
}
export function admin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'ADMIN') throw new HttpError(403, 'Administrator permission is required');
  next();
}
export function csrf(req: Request, _res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-Requested-With') !== 'XMLHttpRequest')
    throw new HttpError(403, 'CSRF validation failed: missing request header');
  const origin = req.get('Origin');
  if (origin && origin !== new URL(env.APP_URL).origin)
    throw new HttpError(403, 'CSRF validation failed: untrusted origin');
  if (req.get('Sec-Fetch-Site') === 'cross-site')
    throw new HttpError(403, 'Cross-site requests are not allowed');
  next();
}
