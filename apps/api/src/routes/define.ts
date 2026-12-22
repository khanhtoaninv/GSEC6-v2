// Khai báo route kèm policy bắt buộc và (tùy chọn) lược đồ thân yêu cầu.
import type { Context, Hono } from 'hono';
import type { z } from 'zod';
import type { AppEnv } from '../env';
import type { Policy } from '../policy';
import { jsonBody } from '../security/validate';

export type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export interface RouteSpec<S extends z.ZodType = z.ZodType> {
  method: Method;
  path: string;
  policy: Policy;
  /** Lược đồ thân JSON; có thì thân đã kiểm nằm ở tham số thứ hai của handler. */
  body?: S;
  /** Cỡ thân tối đa (byte) khi khác mức chung. */
  maxBytes?: number;
  handler: (c: Context<AppEnv>, body: z.infer<S>) => Response | Promise<Response>;
}

/** Sổ route đã khai báo qua `defineRoute` (để test bảo đảm route nào cũng có policy). */
export const ROUTES: { method: Method; path: string; policy: string }[] = [];

export function defineRoute<S extends z.ZodType>(app: Hono<AppEnv>, spec: RouteSpec<S>): void {
  if (!ROUTES.some((r) => r.method === spec.method && r.path === spec.path)) {
    ROUTES.push({ method: spec.method, path: spec.path, policy: spec.policy.name });
  }
  const run = (c: Context<AppEnv>) => spec.handler(c, (c as unknown as Context<{ Variables: { body: z.infer<S> } }>).get('body'));
  if (spec.body) {
    app.on(spec.method.toUpperCase(), spec.path, spec.policy.handler, jsonBody(spec.body, spec.maxBytes) as never, run);
  } else {
    app.on(spec.method.toUpperCase(), spec.path, spec.policy.handler, run);
  }
}
