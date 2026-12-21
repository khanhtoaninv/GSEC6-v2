// Kiểm Origin cho yêu cầu ghi (chống CSRF).
import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';
import { apiError } from './errors';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Kiểm `Origin` cho mọi yêu cầu ghi (chống CSRF, ADR 0001): phải trùng nguồn của chính API
 * (app và API cùng hostname) hoặc nằm trong `ALLOWED_ORIGINS`. Thiếu `Origin` cũng bị chặn.
 */
export function isAllowedOrigin(origin: string | undefined, requestUrl: string, allowed?: string): boolean {
  if (!origin) return false;
  if (origin === new URL(requestUrl).origin) return true;
  const extra = (allowed ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return extra.includes(origin);
}

export const originCheck = createMiddleware<AppEnv>(async (c, next) => {
  if (!SAFE.has(c.req.method) && !isAllowedOrigin(c.req.header('Origin'), c.req.url, c.env.ALLOWED_ORIGINS)) {
    return apiError(c, 403, 'origin');
  }
  await next();
});
