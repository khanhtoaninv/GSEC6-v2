// Nghiệp vụ Task: đổi Task ID, đọc bài thành tệp nội dung.
import { parseTaskCode } from '@gsec/codes';
import { and, desc, eq } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import * as schema from '../db/schema';
import { auditInsert } from './audit';
import { fromStored, type StoredContent } from './links';

type Db = DrizzleD1Database<typeof schema>;

export type ChangeCodeResult = { ok: true } | { ok: false; error: 'invalid' | 'duplicate' | 'not_found' };

/**
 * Đổi Task ID (ADR 0005): một batch cập nhật `code` + 4 cột tách, bảo đảm có Unit đích,
 * ghi `audit_log` mã cũ → mã mới. Liên kết, lượt làm, phiên bản trỏ `task.id` nên tự đúng.
 */
export async function changeTaskCode(
  db: Db,
  taskId: string,
  newCode: string,
  actorId: string | null,
  now = Date.now(),
): Promise<ChangeCodeResult> {
  const addr = parseTaskCode(newCode);
  if (!addr) return { ok: false, error: 'invalid' };
  const cur = await db.query.task.findFirst({ where: eq(schema.task.id, taskId) });
  if (!cur) return { ok: false, error: 'not_found' };
  if (cur.code === newCode) return { ok: true };
  const clash = await db.query.task.findFirst({ where: eq(schema.task.code, newCode) });
  if (clash) return { ok: false, error: 'duplicate' };
  await db.batch([
    db
      .update(schema.task)
      .set({
        code: newCode,
        grade: addr.grade,
        unitNo: addr.unit,
        lesson: addr.lesson,
        taskNo: addr.taskNo,
        updatedAt: now,
      })
      .where(eq(schema.task.id, taskId)),
    db
      .insert(schema.unit)
      .values({ id: crypto.randomUUID(), grade: addr.grade, unitNo: addr.unit })
      .onConflictDoNothing(),
    auditInsert(
      db,
      { actorId, action: 'task.changeCode', targetType: 'task', targetId: taskId, detail: { from: cur.code, to: newCode } },
      now,
    ),
  ]);
  return { ok: true };
}

/** Đọc phiên bản mới nhất của một Task thành tệp nội dung (liên kết đổi lại thành mã hiện tại). */
export async function loadTaskDoc(db: Db, taskId: string) {
  const t = await db.query.task.findFirst({ where: eq(schema.task.id, taskId) });
  if (!t) return null;
  const v = await db.query.taskVersion.findFirst({
    where: and(eq(schema.taskVersion.taskId, taskId)),
    orderBy: desc(schema.taskVersion.version),
  });
  if (!v) return null;
  const all = await db.select({ id: schema.task.id, code: schema.task.code }).from(schema.task);
  const codeById = new Map(all.map((r) => [r.id, r.code]));
  return fromStored(t.code, v.content as StoredContent, codeById);
}
