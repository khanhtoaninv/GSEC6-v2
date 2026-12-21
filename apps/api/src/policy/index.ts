import { createMiddleware } from 'hono/factory';
import type { MiddlewareHandler } from 'hono';
import type { AppEnv, SessionUser } from '../env';
import { apiError } from '../security/errors';

/**
 * Quyền chỉ khai báo ở đây (Kế hoạch v2 mục 2.2, luật 4). Mỗi route phải gắn đúng một policy;
 * test liệt kê route bảo đảm không route nào thiếu.
 */
export interface Policy {
  name: string;
  handler: MiddlewareHandler<AppEnv>;
}

/** Ai cũng gọi được (ví dụ kiểm tra sống). */
export const publicPolicy: Policy = {
  name: 'public',
  handler: createMiddleware<AppEnv>(async (_c, next) => {
    await next();
  }),
};

/** Chỉ người đã đăng nhập có một trong các vai trò. Chưa đăng nhập 401, sai vai trò 403. */
export function rolePolicy(...roles: SessionUser['role'][]): Policy {
  return {
    name: `role:${roles.join(',')}`,
    handler: createMiddleware<AppEnv>(async (c, next) => {
      const user = c.get('user');
      if (!user) return apiError(c, 401, 'unauthenticated');
      if (!roles.includes(user.role)) return apiError(c, 403, 'forbidden');
      await next();
    }),
  };
}
