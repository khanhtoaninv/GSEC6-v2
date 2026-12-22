// "Hoàn thành Lesson" (Spec 10.2): tới card kết thúc ít nhất một lần ở mọi mã bắt buộc của Lesson.
import { and, eq } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Db } from './db';
import { visible } from './learning';

/** Các mã tính vào hoàn thành: bỏ mã `optional`; Lesson chỉ có mã `optional` thì tính tất cả. */
export function countedTasks<T extends { optional: boolean }>(tasks: readonly T[]): T[] {
  const required = tasks.filter((t) => !t.optional);
  return required.length ? required : [...tasks];
}

/** Lượt đang kết thúc của bài `t` có làm Lesson hoàn thành lần đầu không (gọi trước khi ghi lượt). */
export async function completesLesson(db: Db, studentId: string, t: typeof schema.task.$inferSelect): Promise<boolean> {
  const inLesson = and(eq(schema.task.grade, t.grade), eq(schema.task.unitNo, t.unitNo), eq(schema.task.lesson, t.lesson));
  const counted = countedTasks(await db.query.task.findMany({ where: and(visible, inLesson) }));
  if (!counted.some((x) => x.id === t.id)) return false;
  const rows = await db
    .selectDistinct({ id: schema.task.id })
    .from(schema.attempt)
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .innerJoin(schema.task, eq(schema.task.id, schema.taskVersion.taskId))
    .where(and(eq(schema.attempt.studentId, studentId), eq(schema.attempt.status, 'finished'), inLesson));
  const done = new Set(rows.map((r) => r.id));
  return !done.has(t.id) && counted.every((x) => x.id === t.id || done.has(x.id));
}
