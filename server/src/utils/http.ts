import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function normalize(value: unknown): unknown {
  if (value instanceof Prisma.Decimal) return value.toNumber();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalize(item)]));
  return value;
}
export function ok(res: Response, data: unknown, status = 200) {
  return res.status(status).json({ success: true, data: normalize(data) });
}
const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  order: z.enum(['asc', 'desc']).default('asc'),
});
export function pagination(req: Request) {
  const { page, limit, order } = paginationSchema.parse(req.query);
  return { page, limit, order, skip: (page - 1) * limit };
}
export function paged(res: Response, data: unknown[], total: number, page: number, limit: number) {
  return res.json({
    success: true,
    data: normalize(data),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}
export function query(req: Request, name: string): string | undefined {
  const value = req.query[name];
  if (value !== undefined && typeof value !== 'string')
    throw new HttpError(400, `Query parameter ${name} must be a single value`);
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}
export function id(req: Request): string {
  return String(req.params.id);
}
export function requireRecord<T>(record: T | null, label = 'Record'): T {
  if (!record) throw new HttpError(404, `${label} not found`);
  return record;
}
export function csvValue(value: unknown): string {
  let text =
    value === null || value === undefined
      ? ''
      : value instanceof Date
        ? value.toISOString()
        : String(value);
  // Prevent spreadsheet formula injection when a CSV is opened in Excel.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}
