// Khai báo route kèm policy bắt buộc.
import type { Handler, Hono } from 'hono';
import type { AppEnv } from '../env';
import type { Policy } from '../policy';

export type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export interface RouteSpec {
  method: Method;
  path: string;
  policy: Policy;
  handler: Handler<AppEnv>;
}

/** Sổ route đã khai báo qua `defineRoute` (để test bảo đảm route nào cũng có policy). */
export const ROUTES: { method: Method; path: string; policy: string }[] = [];

export function defineRoute(app: Hono<AppEnv>, spec: RouteSpec): void {
  ROUTES.push({ method: spec.method, path: spec.path, policy: spec.policy.name });
  app.on(spec.method.toUpperCase(), spec.path, spec.policy.handler, spec.handler);
}
