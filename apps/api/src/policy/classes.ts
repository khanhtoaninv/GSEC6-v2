// Quyền theo lớp (T6): nơi duy nhất quyết định giáo viên này được xem lớp nào, học sinh nào.
import type { Context } from 'hono';
import { findMember, getClass, type ClassRow } from '../domain/classes';
import type { AppEnv } from '../env';
import { apiError } from '../security/errors';

/** Lớp `:id` nếu là lớp của giáo viên đang gọi, hoặc người gọi là Admin. Mọi trường hợp khác trả 404, không lộ lớp có tồn tại. */
export async function withClass(c: Context<AppEnv>, run: (k: ClassRow) => Promise<Response>): Promise<Response> {
  const me = c.get('user');
  const k = await getClass(c.get('db'), c.req.param('id') as string);
  if (!k || !me || (me.role !== 'admin' && k.teacherId !== me.id)) return apiError(c, 404, 'not_found');
  return run(k);
}

/** Học sinh `:studentId` đang ở lớp `:id`. Em đã rời lớp thì trả 404 như người ngoài. */
export async function withMember(
  c: Context<AppEnv>,
  run: (k: ClassRow, student: NonNullable<Awaited<ReturnType<typeof findMember>>>) => Promise<Response>,
): Promise<Response> {
  return withClass(c, async (k) => {
    const student = await findMember(c.get('db'), k.id, c.req.param('studentId') as string);
    return student ? run(k, student) : apiError(c, 404, 'not_found');
  });
}
