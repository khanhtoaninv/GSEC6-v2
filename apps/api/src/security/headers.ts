import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';

/**
 * Tiêu đề bảo mật cho mọi trả lời của API (Kế hoạch v2 mục 8.1). API chỉ trả JSON nên CSP chặn hết.
 * CSP của hai app giao diện nằm ở `public/_headers` của từng app.
 */
export const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

export const securityHeaders = createMiddleware<AppEnv>(async (c, next) => {
  await next();
  const h = c.res.headers;
  h.set('Content-Security-Policy', API_CSP);
  h.set('X-Content-Type-Options', 'nosniff');
  h.set('Referrer-Policy', 'no-referrer');
  h.set('X-Frame-Options', 'DENY');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Resource-Policy', 'same-origin');
  h.set('Permissions-Policy', 'camera=(), geolocation=(), payment=()');
  // Chỉ tệp audio bài nghe tự khai cách giữ lại; mọi phản hồi khác không được lưu.
  if (!h.has('Cache-Control')) h.set('Cache-Control', 'no-store');
  if (c.env.ENVIRONMENT !== 'dev') {
    h.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
});
