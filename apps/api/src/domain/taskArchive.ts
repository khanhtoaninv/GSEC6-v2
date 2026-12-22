// Ẩn, khôi phục, xóa hẳn Task và tên Unit, Lesson (Spec 3.2a, 13.1c, 13.3).
import type { Authoring } from '@gsec/content/private';
import { and, count, eq, inArray } from 'drizzle-orm';
import type { z } from 'zod';
import * as schema from '../db/schema';
import { auditInsert } from './audit';
import { filesOf } from './audioAssets';
import type { Db } from './db';
import { contentOf, loadShelf } from './taskLoad';

/** Ẩn: gỡ xuất bản và bỏ khỏi Kho Task mặc định, kết quả cũ còn nguyên. Khôi phục thì bài về trạng thái nháp. */
export async function setArchived(db: Db, taskId: string, archived: boolean, actorId: string, now = Date.now()): Promise<boolean> {
  const t = await db.query.task.findFirst({ where: eq(schema.task.id, taskId) });
  if (!t) return false;
  await db.batch([
    db
      .update(schema.task)
      .set({ archivedAt: archived ? now : null, status: 'draft', updatedAt: now })
      .where(eq(schema.task.id, taskId)),
    auditInsert(db, { actorId, action: archived ? 'task.archive' : 'task.restore', targetType: 'task', targetId: taskId, detail: { code: t.code } }, now),
  ]);
  return true;
}

export type RemoveResult = { ok: true; /** Tệp audio của bài; gọi `dropUnused` để dọn. */ files: string[] } | { ok: false; error: 'not_found' } | { ok: false; error: 'blocked'; issues: string[] };

/** Xóa hẳn, chỉ khi chưa học sinh nào làm và không bài nào liên kết tới. Lượt làm thử của Admin xóa theo. */
export async function removeTask(db: Db, taskId: string, actorId: string, now = Date.now()): Promise<RemoveResult> {
  const shelf = await loadShelf(db);
  const e = shelf.get(taskId);
  if (!e) return { ok: false, error: 'not_found' };
  const issues: string[] = [];
  const versions = db.select({ id: schema.taskVersion.id }).from(schema.taskVersion).where(eq(schema.taskVersion.taskId, taskId));
  const done = await db
    .select({ n: count() })
    .from(schema.attempt)
    .innerJoin(schema.user, eq(schema.user.id, schema.attempt.studentId))
    .where(and(inArray(schema.attempt.taskVersionId, versions), eq(schema.user.role, 'student')));
  if (done[0]?.n) issues.push(`Đã có ${done[0].n} lượt làm của học sinh: chỉ ẩn được.`);
  const linked = [...shelf.values()].filter((x) => x !== e && [contentOf(x)?.link?.saveFor, contentOf(x)?.link?.from].includes(taskId));
  if (linked.length) issues.push(`Đang được ${linked.map((x) => x.task.code).join(', ')} liên kết.`);
  if (issues.length) return { ok: false, error: 'blocked', issues };
  const files = await filesOf(db, taskId);
  const admins = db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.role, 'admin'));
  // Học sinh vừa bắt đầu làm xen vào thì khóa ngoại của `attempt` chặn, cả batch không ghi gì.
  await db.batch([
    db.delete(schema.attempt).where(and(inArray(schema.attempt.taskVersionId, versions), inArray(schema.attempt.studentId, admins))),
    db.delete(schema.task).where(eq(schema.task.id, taskId)),
    auditInsert(db, { actorId, action: 'task.delete', targetType: 'task', targetId: taskId, detail: { code: e.task.code, title: e.task.title } }, now),
  ]);
  return { ok: true, files };
}

/** Tên Unit, ghi chú cho AI và tên Lesson. */
export async function listNames(db: Db) {
  const [units, lessons] = await Promise.all([db.query.unit.findMany(), db.query.lessonTitle.findMany()]);
  return {
    units: units.map((u) => ({ grade: u.grade, unit: u.unitNo, name: u.name, aiNotes: u.aiNotes })),
    lessons: lessons.map((l) => ({ grade: l.grade, unit: l.unitNo, lesson: l.lesson, title: l.title })),
  };
}

/** Chỉ sửa Unit đang có Task; không có thao tác tạo hay xóa Unit. */
export async function setUnitInfo(db: Db, u: z.output<typeof Authoring.UnitInfo>, actorId: string, now = Date.now()): Promise<boolean> {
  const row = await db.query.unit.findFirst({ where: and(eq(schema.unit.grade, u.grade), eq(schema.unit.unitNo, u.unit)) });
  if (!row) return false;
  await db.batch([
    db.update(schema.unit).set({ name: u.name || null, aiNotes: u.aiNotes || null }).where(eq(schema.unit.id, row.id)),
    auditInsert(db, { actorId, action: 'unit.update', targetType: 'unit', targetId: row.id, detail: { grade: u.grade, unit: u.unit, name: u.name } }, now),
  ]);
  return true;
}

/** Để trống là bỏ tên, App hiện lại "Lesson N". */
export async function setLessonTitle(db: Db, l: z.output<typeof Authoring.LessonInfo>, actorId: string, now = Date.now()): Promise<boolean> {
  const t = await db.query.task.findFirst({ where: and(eq(schema.task.grade, l.grade), eq(schema.task.unitNo, l.unit), eq(schema.task.lesson, l.lesson)) });
  if (!t) return false;
  const key = { grade: l.grade, unitNo: l.unit, lesson: l.lesson };
  const at = and(eq(schema.lessonTitle.grade, l.grade), eq(schema.lessonTitle.unitNo, l.unit), eq(schema.lessonTitle.lesson, l.lesson));
  await db.batch([
    l.title
      ? db.insert(schema.lessonTitle).values({ ...key, title: l.title }).onConflictDoUpdate({ target: [schema.lessonTitle.grade, schema.lessonTitle.unitNo, schema.lessonTitle.lesson], set: { title: l.title } })
      : db.delete(schema.lessonTitle).where(at),
    auditInsert(db, { actorId, action: 'lesson.update', targetType: 'lesson', targetId: `${l.grade}-${l.unit}-${l.lesson}`, detail: { title: l.title } }, now),
  ]);
  return true;
}
