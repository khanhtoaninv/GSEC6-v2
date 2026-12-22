// Nghiệp vụ Kho Task tối thiểu của Admin (GĐ1): danh sách theo Task ID, xuất bản / gỡ xuất bản (Spec 13.3).
import { checkTask } from '@gsec/content/private';
import { asc, desc, eq } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { AppEnvName } from '../env';
import { auditInsert } from './audit';
import type { Db } from './db';
import { fromStored, type StoredContent } from './links';

async function latest(db: Db, taskId: string) {
  return db.query.taskVersion.findFirst({ where: eq(schema.taskVersion.taskId, taskId), orderBy: desc(schema.taskVersion.version) });
}

async function maps(db: Db) {
  const all = await db.select({ id: schema.task.id, code: schema.task.code }).from(schema.task);
  return { codeById: new Map(all.map((r) => [r.id, r.code])), codes: new Set(all.map((r) => r.code)) };
}

/** Kiểm bản mới nhất theo đích xuất bản của môi trường (production chặn nội dung giả định). */
async function check(db: Db, t: typeof schema.task.$inferSelect, target: AppEnvName) {
  const v = await latest(db, t.id);
  if (!v) return { v, issues: [{ level: 'error' as const, path: '', message: 'Chưa có phiên bản nội dung.' }] };
  const { codeById, codes } = await maps(db);
  const doc = fromStored(t.code, v.content as StoredContent, codeById);
  return { v, issues: checkTask(doc, { codes, target }).issues };
}

export async function listAdminTasks(db: Db, target: AppEnvName) {
  const rows = await db.query.task.findMany({ orderBy: [asc(schema.task.code)] });
  return Promise.all(
    rows.map(async (t) => {
      const { v, issues } = await check(db, t, target);
      return {
        id: t.id,
        code: t.code,
        title: t.title,
        formId: t.formId,
        status: t.status,
        archived: t.archivedAt !== null,
        version: v?.version ?? 0,
        provisional: v?.provisional ?? false,
        issues: issues.map((i) => ({ level: i.level, message: i.message })),
      };
    }),
  );
}

export type PublishResult = { ok: true } | { ok: false; error: 'not_found' | 'blocked'; issues?: string[] };

export async function publishTask(db: Db, taskId: string, target: AppEnvName, actorId: string): Promise<PublishResult> {
  const t = await db.query.task.findFirst({ where: eq(schema.task.id, taskId) });
  if (!t) return { ok: false, error: 'not_found' };
  const { v, issues } = await check(db, t, target);
  if (!v || issues.length > 0) return { ok: false, error: 'blocked', issues: issues.map((i) => i.message) };
  const now = Date.now();
  await db.batch([
    db.update(schema.task).set({ status: 'published', updatedAt: now }).where(eq(schema.task.id, taskId)),
    db.update(schema.taskVersion).set({ publishedAt: v.publishedAt ?? now }).where(eq(schema.taskVersion.id, v.id)),
    auditInsert(db, { actorId, action: 'task.publish', targetType: 'task', targetId: taskId, detail: { code: t.code, version: v.version } }, now),
  ]);
  return { ok: true };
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
