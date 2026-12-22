// Trang Task Form của Admin (Spec 13.1c, lớp 2): chữ và tham số theo dạng, nháp, xuất bản. Bản đã xuất bản không bao giờ bị sửa,
// lượt làm đã ghim bản nào thì giữ bản đó; mỗi bản chỉ lưu mục khác mặc định.
import { FORM_DEFS, type FormId } from '@gsec/content';
import { checkFormLayer, sameLayer, trimLayer, type FormDetail, type FormLayer, type FormRow, type FormTask, type Issue } from '@gsec/content/private';
import { desc, eq, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import { auditInsert } from './audit';
import { failsGuard, isDuplicate, type Db } from './db';
import { contentOf, loadShelf, type Shelf } from './taskLoad';

type VersionRow = typeof schema.taskFormVersion.$inferSelect;
export interface FormBase {
  version: number;
  rev: number;
}

const layerOf = (v: VersionRow | undefined): FormLayer => ({ texts: (v?.texts ?? {}) as FormLayer['texts'], params: (v?.params ?? {}) as FormLayer['params'] });
const versionsOf = (db: Db, id: FormId) => db.query.taskFormVersion.findMany({ where: eq(schema.taskFormVersion.formId, id), orderBy: desc(schema.taskFormVersion.version) });
const liveOf = (rows: readonly VersionRow[]) => rows.find((v) => v.status === 'published')?.version ?? null;

function tasksOf(shelf: Shelf, id: FormId): FormTask[] {
  return [...shelf.values()]
    .filter((e) => e.task.formId === id && e.task.archivedAt === null)
    .map((e) => {
      const o = contentOf(e)?.overrides;
      const keys = (['texts', 'params'] as const).flatMap((part) => Object.keys(o?.[part] ?? {}).map((k) => `${part}.${k}`));
      return { id: e.task.id, code: e.task.code, title: e.task.title, status: e.task.status, overrides: keys };
    });
}

export async function listForms(db: Db): Promise<FormRow[]> {
  const [shelf, all] = await Promise.all([loadShelf(db), db.query.taskFormVersion.findMany({ orderBy: desc(schema.taskFormVersion.version) })]);
  return FORM_DEFS.map(({ id }) => {
    const rows = all.filter((v) => v.formId === id);
    const last = trimLayer(id, layerOf(rows[0]));
    const tasks = tasksOf(shelf, id);
    return {
      id,
      version: rows[0]?.version ?? 0,
      draft: rows[0]?.status === 'draft',
      liveVersion: liveOf(rows),
      edited: Object.keys(last.texts).length + Object.keys(last.params).length,
      tasks: tasks.length,
      overridden: tasks.filter((t) => t.overrides.length > 0).length,
    };
  });
}

export async function formDetail(db: Db, id: FormId): Promise<FormDetail> {
  const [shelf, rows] = await Promise.all([loadShelf(db), versionsOf(db, id)]);
  const [last] = rows;
  return { id, version: last?.version ?? 0, rev: last?.rev ?? 0, draft: last?.status === 'draft', liveVersion: liveOf(rows), ...trimLayer(id, layerOf(last)), tasks: tasksOf(shelf, id) };
}

export type FormResult = { ok: true } | { ok: false; error: 'conflict' } | { ok: false; error: 'invalid'; issues: Issue[] };

const matches = (v: VersionRow | undefined, base: FormBase) => (v?.version ?? 0) === base.version && (v?.rev ?? 0) === base.rev;
/** `rev` mới, hoặc NULL khi bản nháp đã bị ghi hay xuất bản từ lúc đọc: cả batch bị hoàn tác. */
const nextRev = (rev: number) => sql<number>`CASE WHEN ${schema.taskFormVersion.rev} = ${rev} AND ${schema.taskFormVersion.status} = 'draft' THEN ${rev + 1} ELSE NULL END`;

async function guarded(work: Promise<unknown>): Promise<FormResult> {
  try {
    await work;
    return { ok: true };
  } catch (e) {
    if (failsGuard(e, 'task_form_version.rev') || isDuplicate(e, 'task_form_version.form_id')) return { ok: false, error: 'conflict' };
    throw e;
  }
}

/** Lưu nháp; không khác bản mới nhất thì không ghi gì. */
export async function saveForm(db: Db, id: FormId, base: FormBase, layer: FormLayer, actorId: string, now = Date.now()): Promise<FormResult> {
  const [last] = await versionsOf(db, id);
  if (!matches(last, base)) return { ok: false, error: 'conflict' };
  const issues = checkFormLayer(id, layer);
  if (issues.length) return { ok: false, error: 'invalid', issues };
  if (last && sameLayer(id, layerOf(last), layer)) return { ok: true };
  const next = trimLayer(id, layer);
  const draft = last?.status === 'draft' ? last : null;
  const version = draft?.version ?? base.version + 1;
  return guarded(
    db.batch([
      draft
        ? db.update(schema.taskFormVersion).set({ ...next, rev: nextRev(base.rev) }).where(eq(schema.taskFormVersion.id, draft.id))
        : db.insert(schema.taskFormVersion).values({ id: crypto.randomUUID(), formId: id, version, ...next, status: 'draft', createdAt: now }),
      auditInsert(db, { actorId, action: 'form.save', targetType: 'form', targetId: id, detail: { form: id, version } }, now),
    ]),
  );
}

/** Xuất bản bản nháp: lượt mở mới của học sinh dùng bản này. Không có nháp thì coi như đã đổi ở nơi khác. */
export async function publishForm(db: Db, id: FormId, base: FormBase, actorId: string, now = Date.now()): Promise<FormResult> {
  const [last] = await versionsOf(db, id);
  if (!last || last.status !== 'draft' || !matches(last, base)) return { ok: false, error: 'conflict' };
  // Danh mục chữ có thể đã đổi theo bản App mới kể từ lúc lưu nháp.
  const issues = checkFormLayer(id, trimLayer(id, layerOf(last)));
  if (issues.length) return { ok: false, error: 'invalid', issues };
  return guarded(
    db.batch([
      db.update(schema.taskFormVersion).set({ status: 'published', publishedAt: now, rev: nextRev(base.rev) }).where(eq(schema.taskFormVersion.id, last.id)),
      auditInsert(db, { actorId, action: 'form.publish', targetType: 'form', targetId: id, detail: { form: id, version: last.version } }, now),
    ]),
  );
}
