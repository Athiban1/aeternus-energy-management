import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../config/database.js';
import { env } from '../config/env.js';
import { authenticate, cookieName, cookieOptions } from '../middleware/auth.js';
import { HttpError, ok } from '../utils/http.js';

export const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  preferences: { select: { compact: true, preferredTheme: true, preferredTimeRange: true } },
} as const;
export const authRoutes = Router();
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many login attempts. Try again in 15 minutes.' },
});
authRoutes.post('/login', loginLimit, async (req, res) => {
  const { email, password } = z
    .object({
      email: z.email().transform((value) => value.toLowerCase()),
      password: z.string().min(1).max(72),
    })
    .parse(req.body);
  const user = await db.user.findUnique({ where: { email } });
  // A fixed valid hash keeps unknown-user responses from having an obvious fast path.
  const valid = await bcrypt.compare(
    password,
    user?.passwordHash ?? '$2b$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW',
  );
  if (!user || !valid) throw new HttpError(401, 'Email or password is incorrect');
  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: '8h',
    algorithm: 'HS256',
    issuer: 'aeternus-energy',
    audience: 'aeternus-web',
  });
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: 8 * 60 * 60 * 1000 });
  ok(res, await db.user.findUnique({ where: { id: user.id }, select: publicUserSelect }));
});
authRoutes.post('/logout', (_req, res) => {
  res.clearCookie(cookieName, cookieOptions);
  ok(res, null);
});
authRoutes.get('/me', authenticate, async (req, res) => {
  ok(res, await db.user.findUnique({ where: { id: req.user!.id }, select: publicUserSelect }));
});
