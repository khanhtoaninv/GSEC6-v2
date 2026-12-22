// Kiểm thân yêu cầu JSON bằng Zod.
import { createMiddleware } from 'hono/factory';
import type { z } from 'zod';
import type { AppEnv } from '../env';
import { readLimited } from './body';
import { apiError } from './errors';

/** Giới hạn thân yêu cầu JSON (byte) trước khi đọc. */
export const MAX_JSON_BYTES = 64 * 1024;
/** Route nhận cả một bài (soạn, xem trước) cần rộng hơn. */
export const MAX_TASK_BYTES = 512 * 1024;

/**
 * Kiểm thân JSON bằng Zod (Kế hoạch v2 mục 8.1). Sai thì 400 kèm đường dẫn trường lỗi,
 * không lặp lại giá trị người dùng gửi. Cỡ tính theo số byte đọc được: `Content-Length` có thể thiếu hoặc sai.
 */
export function jsonBody<S extends z.ZodType>(schema: S, max = MAX_JSON_BYTES) {
  return createMiddleware<AppEnv & { Variables: { body: z.infer<S> } }>(async (c, next) => {
    const bad = () => apiError(c, 400, 'invalid', { fields: ['(body)'] });
    // Khai cỡ quá lớn thì từ chối luôn, khỏi đọc.
    if (Number(c.req.header('Content-Length') ?? '0') > max) return bad();
    const bytes = await readLimited(c.req.raw.body, max);
    if (!bytes) return bad();
    let raw: unknown;
    try {
      raw = JSON.parse(new TextDecoder().decode(bytes));
    } catch {
      return bad();
    }
    const r = schema.safeParse(raw);
    if (!r.success) {
      return apiError(c, 400, 'invalid', { fields: r.error.issues.map((i) => i.path.join('.') || '(body)') });
    }
    c.set('body', r.data);
    await next();
  });
}
