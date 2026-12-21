import type { Hono } from 'hono';
import type { AppEnv } from '../env';
import { publicPolicy } from '../policy';
import { defineRoute } from './define';

/** Kiểm tra sống; không trả thông tin nội bộ ngoài tên môi trường. */
export function healthRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'get',
    path: '/api/health',
    policy: publicPolicy,
    handler: (c) => c.json({ ok: true, env: c.env.ENVIRONMENT }),
  });
}
