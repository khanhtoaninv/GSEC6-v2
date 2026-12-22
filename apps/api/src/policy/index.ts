// Quyền chỉ khai báo ở đây (Kế hoạch v2 mục 2.2, luật 4); mọi route gắn đúng một policy.
import type { Context, MiddlewareHandler } from 'hono';
import { createMiddleware } from 'hono/factory';
import type { AppEnv, Role, SessionUser } from '../env';
import { apiError } from '../security/errors';

export interface Policy {
  name: string;
  handler: MiddlewareHandler<AppEnv>;
}

/** Ai cũng gọi được (kiểm tra sống, đăng nhập). */
export const publicPolicy: Policy = {
  name: 'public',
  handler: createMiddleware<AppEnv>(async (_c, next) => {
    await next();
  }),
};

/** Admin ở staging/production phải bật TOTP và phiên đã qua TOTP (Kế hoạch v2 Q4 của 12.1). */
export function adminMfaMissing(c: Context<AppEnv>, user: SessionUser): boolean {
  if (user.role !== 'admin') return false;
  if ((c.env?.ENVIRONMENT ?? 'production') === 'dev') return false;
  return !(user.totpEnabled && user.mfaOk);
}

interface Options {
  /** Cho phép khi tài khoản còn phải đổi mật khẩu (đổi mật khẩu, xem mình, đăng xuất). */
  duringPasswordChange?: boolean;
  /** Cho phép Admin chưa bật TOTP (chỉ các bước bật TOTP). */
  withoutMfa?: boolean;
}

/** Chỉ người đã đăng nhập có một trong các vai trò. Chưa đăng nhập 401, sai vai trò 403. */
export function rolePolicy(roles: Role[], opts: Options = {}): Policy {
  return {
    name: `role:${roles.join(',')}${opts.duringPasswordChange ? '+pw' : ''}${opts.withoutMfa ? '+nomfa' : ''}`,
    handler: createMiddleware<AppEnv>(async (c, next) => {
      const user = c.get('user');
      if (!user) return apiError(c, 401, 'unauthenticated');
      if (!roles.includes(user.role)) return apiError(c, 403, 'forbidden');
      if (user.mustChangePassword && !opts.duringPasswordChange) return apiError(c, 403, 'must_change_password');
      if (!opts.withoutMfa && !opts.duringPasswordChange && adminMfaMissing(c, user)) {
        return apiError(c, 403, 'totp_required');
      }
      await next();
    }),
  };
}

export const signedInPolicy = rolePolicy(['student', 'teacher', 'admin'], { duringPasswordChange: true });
/** Làm bài: học sinh; Admin được làm thử. */
export const learnerPolicy = rolePolicy(['student', 'admin']);
/** Vào lớp, rời lớp: chỉ học sinh. */
export const studentPolicy = rolePolicy(['student']);
/** Trang Giáo viên; quyền với từng lớp kiểm tiếp ở `policy/classes`. */
export const teacherPolicy = rolePolicy(['teacher', 'admin']);
export const adminPolicy = rolePolicy(['admin']);
export const adminSetupPolicy = rolePolicy(['admin'], { withoutMfa: true });
