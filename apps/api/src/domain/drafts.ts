// Soạn bài: mở, tạo, lưu nháp (Spec 13.1b, 13.1c; F4, F5 của GĐ4). Bản đã xuất bản không bao giờ bị sửa: lưu là ghi vào
// bản nháp ở trên nó, nên học sinh và lượt đang làm không thấy gì tới khi xuất bản.
import { parseTaskCode } from '@gsec/codes';
import { formDef, resolveFormTexts, resolveParams } from '@gsec/content';
import { checkTask, type Issue, type TaskDetail, type TaskDoc } from '@gsec/content/private';
import { and, desc, eq, isNotNull, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { AppEnvName } from '../env';
import { auditInsert } from './audit';
import { assetRow, audioOf, filesOf, keyOf } from './audioAssets';
import { failsGuard, type Db } from './db';
import { toStored } from './links';
import { contentOf, docOf, idByCode, loadShelf, partnersOf, type Shelf } from './taskLoad';

/** Chữ và tham số hiện hành của một Task Form: mặc định và lớp 2 đã xuất bản. */
export async function formLayer(db: Db, formId: string) {
  const form = await db.query.taskFormVersion.findFirst({
    where: and(eq(schema.taskFormVersion.formId, formId), eq(schema.taskFormVersion.status, 'published')),
    orderBy: desc(schema.taskFormVersion.version),
  });
  return { texts: form?.texts as Record<string, string> | undefined, params: form?.params as Record<string, unknown> | undefined };
}

export async function taskDetail(db: Db, taskId: string, target: AppEnvName): Promise<TaskDetail | null> {
  const shelf = await loadShelf(db);
  const e = shelf.get(taskId);
  const doc = e && docOf(shelf, e);
  if (!e?.version || !doc) return null;
  const live = await db.query.taskVersion.findFirst({
    where: and(eq(schema.taskVersion.taskId, taskId), isNotNull(schema.taskVersion.publishedAt)),
    orderBy: desc(schema.taskVersion.version),
  });
  const layer = await formLayer(db, e.task.formId);
  const def = formDef(doc.form);
  return {
    id: taskId,
    status: e.task.status,
    archived: e.task.archivedAt !== null,
    updatedAt: e.task.updatedAt,
    version: e.version.version,
    draft: e.version.publishedAt === null,
    liveVersion: live?.version ?? null,
    needsReview: e.task.needsReview,
    target,
    doc,
    texts: resolveFormTexts(def, layer),
    params: resolveParams(def, layer) as Record<string, unknown>,
    partners: partnersOf(shelf, taskId),
  };
}

const structural = (path: string, message: string): Issue => ({ level: 'error', path, message });

/** Kiểm một bài gửi lên. Lưu đúng JSON đã nhận (không qua lược đồ) để thứ tự và trường giữ y nguyên. */
function readDoc(shelf: Shelf, raw: Record<string, unknown>): { doc: TaskDoc; issues: null } | { doc: null; issues: Issue[] } {
  const r = checkTask(raw, { codes: new Set(idByCode(shelf).keys()) });
  const issues = r.issues.filter((i) => i.level === 'error');
  return r.valid ? { doc: raw as TaskDoc, issues: null } : { doc: null, issues };
}

function stored(shelf: Shelf, doc: TaskDoc) {
  const { content, unresolved } = toStored(doc, idByCode(shelf));
  const issues = unresolved.map((code) => structural('link', `Mã liên kết ${code} chưa có trong Kho Task.`));
  return { content, issues };
}

export type CreateResult = { ok: true; id: string } | { ok: false; error: 'duplicate' } | { ok: false; error: 'invalid'; issues: Issue[] };

/** Tạo bài mới ở trạng thái nháp; Unit chưa có thì tự có (Spec 3.2a). */
export async function createTask(db: Db, raw: Record<string, unknown>, actorId: string, now = Date.now()): Promise<CreateResult> {
  const shelf = await loadShelf(db);
  const { doc, issues } = readDoc(shelf, raw);
  if (!doc) return { ok: false, error: 'invalid', issues };
  const addr = parseTaskCode(doc.code);
  if (!addr) return { ok: false, error: 'invalid', issues: [structural('code', 'Task ID không hợp lệ.')] };
  if (idByCode(shelf).has(doc.code)) return { ok: false, error: 'duplicate' };
  const s = stored(shelf, doc);
  if (audioOf(s.content)?.file) s.issues.push(structural('body.audio.file', 'Tệp audio tải lên sau khi đã tạo bài.'));
  if (s.issues.length) return { ok: false, error: 'invalid', issues: s.issues };
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(schema.unit).values({ id: crypto.randomUUID(), grade: addr.grade, unitNo: addr.unit }).onConflictDoNothing(),
    db.insert(schema.task).values({
      id,
      code: doc.code,
      grade: addr.grade,
      unitNo: addr.unit,
      lesson: addr.lesson,
      taskNo: addr.taskNo,
      title: doc.title,
      formId: doc.form,
      optional: doc.optional ?? false,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    }),
    db.insert(schema.taskVersion).values({ id: crypto.randomUUID(), taskId: id, version: 1, content: s.content, provisional: doc.provisional.flag, createdAt: now }),
    auditInsert(db, { actorId, action: 'task.create', targetType: 'task', targetId: id, detail: { code: doc.code, form: doc.form } }, now),
  ]);
  return { ok: true, id };
}

export type SaveResult =
  | { ok: true; /** Tệp audio bản nháp vừa bỏ; gọi `dropUnused` để dọn. */ dropped: string[] }
  | { ok: false; error: 'not_found' | 'conflict' }
  | { ok: false; error: 'invalid'; issues: Issue[] };

/** Lưu nháp. `base` khác thời điểm sửa hiện tại là người khác đã đổi bài: không ghi gì. */
export async function saveDraft(db: Db, taskId: string, base: number, raw: Record<string, unknown>, actorId: string, at = Date.now()): Promise<SaveResult> {
  const shelf = await loadShelf(db);
  const e = shelf.get(taskId);
  if (!e?.version) return { ok: false, error: 'not_found' };
  if (e.task.updatedAt !== base) return { ok: false, error: 'conflict' };
  const { doc, issues } = readDoc(shelf, raw);
  if (!doc) return { ok: false, error: 'invalid', issues };
  const s = stored(shelf, doc);
  if (doc.code !== e.task.code) s.issues.push(structural('code', 'Đổi Task ID bằng nút Đổi Task ID.'));
  if (doc.form !== e.task.formId) s.issues.push(structural('form', 'Không đổi được Task Form của bài đã tạo.'));
  const files = await filesOf(db, taskId);
  const file = audioOf(s.content)?.file;
  if (file && !files.includes(keyOf(file))) s.issues.push(structural('body.audio.file', 'Tệp audio không thuộc bài này.'));
  if (s.issues.length) return { ok: false, error: 'invalid', issues: s.issues };
  if (JSON.stringify(s.content) === JSON.stringify(contentOf(e))) return { ok: true, dropped: [] };

  const { version } = e;
  const now = Math.max(at, base + 1);
  const isDraft = version.publishedAt === null;
  const id = isDraft ? version.id : crypto.randomUUID();
  const everPublished = !isDraft || (await db.query.taskVersion.findFirst({ where: and(eq(schema.taskVersion.taskId, taskId), isNotNull(schema.taskVersion.publishedAt)) })) !== undefined;
  const flags = { content: s.content, provisional: doc.provisional.flag };
  const work = db.batch([
    db
      .update(schema.task)
      .set({
        // NULL làm hỏng cả batch khi có người lưu xen vào từ lúc đọc.
        updatedAt: sql<number>`CASE WHEN ${schema.task.updatedAt} = ${base} THEN ${now} ELSE NULL END`,
        // Bài chưa từng xuất bản thì chưa ai thấy: tên trong Kho Task theo luôn bản nháp.
        ...(everPublished ? {} : { title: doc.title, optional: doc.optional ?? false }),
      })
      .where(eq(schema.task.id, taskId)),
    isDraft
      ? db.update(schema.taskVersion).set(flags).where(eq(schema.taskVersion.id, id))
      : db.insert(schema.taskVersion).values({ id, taskId, version: version.version + 1, ...flags, createdAt: now }),
    db.delete(schema.audioAsset).where(eq(schema.audioAsset.taskVersionId, id)),
    ...assetRow(id, s.content, now).map((r) => db.insert(schema.audioAsset).values(r)),
    auditInsert(db, { actorId, action: 'task.save', targetType: 'task', targetId: taskId, detail: { code: doc.code, version: isDraft ? version.version : version.version + 1 } }, now),
  ]);
  try {
    await work;
  } catch (x) {
    if (failsGuard(x, 'task.updated_at')) return { ok: false, error: 'conflict' };
    throw x;
  }
  return { ok: true, dropped: files.filter((k) => !file || k !== keyOf(file)) };
}
