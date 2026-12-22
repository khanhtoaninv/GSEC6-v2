// Kho Task của Admin: danh sách theo Task ID, xuất bản, xuất bản cả cặp, gỡ xuất bản, "Đã rà lại" (Spec 13.1a, 13.1c, 13.3).
import type { TaskRow } from '@gsec/content/private';
import { and, count, eq, isNotNull } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import * as schema from '../db/schema';
import type { AppEnvName } from '../env';
import { auditInsert } from './audit';
import type { Db } from './db';
import { contentOf, issuesOf, isLive, loadShelf, partnersOf, receiversOf, type Entry, type Shelf, type VersionRecord } from './taskLoad';

export async function listAdminTasks(db: Db, target: AppEnvName): Promise<TaskRow[]> {
  const shelf = await loadShelf(db);
  return [...shelf.values()].map((e) => ({
    id: e.task.id,
    code: e.task.code,
    title: e.task.title,
    formId: e.task.formId,
    status: e.task.status,
    archived: e.task.archivedAt !== null,
    optional: e.task.optional,
    version: e.version?.version ?? 0,
    draft: e.version?.publishedAt === null,
    provisional: e.version?.provisional ?? false,
    needsReview: e.task.needsReview,
    issues: issuesOf(shelf, e, target),
  }));
}

export type PublishResult = { ok: true } | { ok: false; error: 'not_found' | 'blocked'; issues?: string[] };
type Published = Entry & { version: VersionRecord };

/** Câu lệnh xuất bản một bài đã qua kiểm: tên và cờ không bắt buộc chỉ lúc này mới chép từ nội dung ra Task (F4). */
async function publishOps(db: Db, shelf: Shelf, { task, version }: Published, actorId: string, now: number, reviewed: ReadonlySet<string>) {
  const content = contentOf({ task, version });
  const ops: BatchItem<'sqlite'>[] = [
    db
      .update(schema.task)
      .set({ status: 'published', title: content?.title ?? task.title, optional: content?.optional ?? false, updatedAt: now, ...(reviewed.has(task.id) ? { needsReview: false } : {}) })
      .where(eq(schema.task.id, task.id)),
    db.update(schema.taskVersion).set({ publishedAt: version.publishedAt ?? now }).where(eq(schema.taskVersion.id, version.id)),
    auditInsert(db, { actorId, action: 'task.publish', targetType: 'task', targetId: task.id, detail: { code: task.code, version: version.version } }, now),
  ];
  if (version.publishedAt !== null) return ops;
  // Bản mới của mã nguồn: card nguồn ở mã nhận đang chạy có thể đã đổi.
  const before = await db.select({ n: count() }).from(schema.taskVersion).where(and(eq(schema.taskVersion.taskId, task.id), isNotNull(schema.taskVersion.publishedAt)));
  if (!before[0]?.n) return ops;
  for (const r of receiversOf(shelf, task.id)) {
    if (isLive(shelf.get(r.id)) && !reviewed.has(r.id)) ops.push(db.update(schema.task).set({ needsReview: true }).where(eq(schema.task.id, r.id)));
  }
  return ops;
}

/** Xuất bản các bài cùng một lần: một bài lỗi thì không bài nào được xuất bản. */
async function publishAll(db: Db, shelf: Shelf, ids: string[], target: AppEnvName, actorId: string): Promise<PublishResult> {
  const entries = ids.map((id) => shelf.get(id)).filter((e) => e !== undefined);
  const issues = entries.flatMap((e) => {
    const found = e.task.archivedAt !== null ? ['Bài đang ẩn, cần khôi phục trước.'] : issuesOf(shelf, e, target, ids.length > 1 ? ids.find((x) => x !== e.task.id) : undefined).map((i) => i.message);
    return ids.length > 1 ? found.map((m) => `${e.task.code}: ${m}`) : found;
  });
  if (issues.length > 0) return { ok: false, error: 'blocked', issues };
  const now = Date.now();
  const reviewed = new Set(ids.length > 1 ? ids : []);
  const ops: BatchItem<'sqlite'>[] = [];
  for (const e of entries) ops.push(...(await publishOps(db, shelf, e as Published, actorId, now, reviewed)));
  await db.batch(ops as [BatchItem<'sqlite'>, ...BatchItem<'sqlite'>[]]);
  return { ok: true };
}

export async function publishTask(db: Db, taskId: string, target: AppEnvName, actorId: string): Promise<PublishResult> {
  const shelf = await loadShelf(db);
  return shelf.has(taskId) ? publishAll(db, shelf, [taskId], target, actorId) : { ok: false, error: 'not_found' };
}

/** Xuất bản cả cặp nguồn và nhận; gọi từ mã nào của cặp cũng được. */
export async function publishPair(db: Db, taskId: string, partnerId: string, target: AppEnvName, actorId: string): Promise<PublishResult> {
  const shelf = await loadShelf(db);
  const linked = shelf.has(taskId) && partnersOf(shelf, taskId).some((p) => p.id === partnerId);
  return linked ? publishAll(db, shelf, [taskId, partnerId], target, actorId) : { ok: false, error: 'not_found' };
}

export async function unpublishTask(db: Db, taskId: string, actorId: string): Promise<boolean> {
  const t = await db.query.task.findFirst({ where: eq(schema.task.id, taskId) });
  if (!t) return false;
  const now = Date.now();
  await db.batch([
    db.update(schema.task).set({ status: 'draft', updatedAt: now }).where(eq(schema.task.id, taskId)),
    auditInsert(db, { actorId, action: 'task.unpublish', targetType: 'task', targetId: taskId, detail: { code: t.code } }, now),
  ]);
  return true;
}

/** "Đã rà lại": người soạn đã xem card nguồn của mã nhận sau khi mã nguồn đổi. */
export async function markReviewed(db: Db, taskId: string, actorId: string): Promise<boolean> {
  const t = await db.query.task.findFirst({ where: eq(schema.task.id, taskId) });
  if (!t) return false;
  const now = Date.now();
  await db.batch([
    db.update(schema.task).set({ needsReview: false }).where(eq(schema.task.id, taskId)),
    auditInsert(db, { actorId, action: 'task.reviewed', targetType: 'task', targetId: taskId, detail: { code: t.code } }, now),
  ]);
  return true;
}
