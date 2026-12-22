import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { AppEnv } from '../env';

/** Mã lỗi trả cho app; không bao giờ kèm dữ liệu người dùng hay chi tiết nội bộ. */
export type ErrorCode =
  | 'origin'
  | 'unauthenticated'
  | 'forbidden'
  | 'invalid'
  | 'not_found'
  | 'rate_limited'
  | 'invalid_login'
  | 'totp_required'
  | 'invalid_totp'
  | 'must_change_password'
  | 'weak_password'
  | 'conflict'
  | 'service_down'
  | 'internal';

export function apiError<E extends AppEnv>(
  c: Context<E>,
  status: ContentfulStatusCode,
  code: ErrorCode,
  extra?: object,
) {
  const requestId = (c as unknown as Context<AppEnv>).get('requestId');
  return c.json({ error: code, requestId, ...extra }, status);
}

/**
 * Ghi log lỗi không có dữ liệu cá nhân (Kế hoạch v2 mục 8.2): chỉ mã yêu cầu, phương thức,
 * đường dẫn và tên lỗi; không ghi thân yêu cầu, tham số hay thông điệp lỗi.
 */
export function logError(c: Context<AppEnv>, err: unknown): void {
  console.error(
    JSON.stringify({
      level: 'error',
      requestId: c.get('requestId'),
      method: c.req.method,
      path: new URL(c.req.url).pathname,
      name: err instanceof Error ? err.name : typeof err,
    }),
  );
}
