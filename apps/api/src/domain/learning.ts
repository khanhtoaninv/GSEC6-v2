// Nghiệp vụ học: danh sách mã, mở mã, lượt làm (ghim phiên bản), mã kế tiếp (Spec 3.1, 4.3, 10.1, 14.3).
import { formDef, resolveFormTexts, resolveParams, type FormId, type Resume, type Source } from '@gsec/content';
import { toPublic, type TaskDoc } from '@gsec/content/private';
import { GRADERS, graderFor, type UnitRecord } from '@gsec/grading';
import { and, asc, desc, eq, isNotNull, isNull, sql, type SQL } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import * as schema from '../db/schema';
import { failsGuard, type Db } from './db';
import { fromStored, type StoredContent } from './links';
import { sourceOf, storeOps, type SavedLine } from './saved';
import { serviceConfig } from './settings';

/** Task Form đã có bộ chấm; dạng khác trả "later" (chat.later). */
export const SUPPORTED_FORMS = Object.keys(GRADERS) as readonly FormId[];

type TaskRow = typeof schema.task.$inferSelect;

/** Bài học sinh mở được: đã xuất bản, không lưu trữ. */
export const visible = and(eq(schema.task.status, 'published'), isNull(schema.task.archivedAt));

/** Khối của lớp học sinh chấp nhận gần nhất; chưa ở lớp nào thì undefined (Spec 3.2a). */
async function classGrade(db: Db, userId: string): Promise<number | undefined> {
  const rows = await db
    .select({ grade: schema.klass.grade })
    .from(schema.enrollment)
    .innerJoin(schema.klass, eq(schema.klass.id, schema.enrollment.classId))
    .where(and(eq(schema.enrollment.studentId, userId), isNull(schema.enrollment.leftAt), isNull(schema.klass.archivedAt)))
    .orderBy(desc(schema.enrollment.joinedAt))
    .limit(1);
  return rows[0]?.grade;
}

/**
 * Khối và Unit hiện tại (Spec 3.2a). Khối: theo lớp học, chưa ở lớp nào thì theo mã mở gần nhất, mặc định 6.
 * Unit: của mã mở gần nhất trong khối đó, chưa mở mã nào thì Unit nhỏ nhất có bài.
 */
export async function currentPlace(db: Db, userId: string) {
  const ofClass = await classGrade(db, userId);
  const last = await db
    .select({ grade: schema.task.grade, unitNo: schema.task.unitNo })
    .from(schema.attempt)
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .innerJoin(schema.task, eq(schema.task.id, schema.taskVersion.taskId))
    .where(and(eq(schema.attempt.studentId, userId), ofClass === undefined ? undefined : eq(schema.task.grade, ofClass)))
    .orderBy(desc(schema.attempt.startedAt))
    .limit(1);
  if (last[0]) return { grade: last[0].grade, unit: last[0].unitNo };
  const grade = ofClass ?? 6;
  const first = await db
    .select({ unitNo: schema.task.unitNo })
    .from(schema.task)
    .where(and(visible, eq(schema.task.grade, grade)))
    .orderBy(asc(schema.task.unitNo))
    .limit(1);
  return { grade, unit: first[0]?.unitNo ?? 1 };
}

/** Mọi mã đã xuất bản của khối hiện tại (chip Lesson, 3 số cuối), kèm dấu đã xong. */
export async function listTasks(db: Db, userId: string) {
  const place = await currentPlace(db, userId);
  const rows = await db.query.task.findMany({
    where: and(visible, eq(schema.task.grade, place.grade)),
    orderBy: [asc(schema.task.code)],
  });
  const done = await db
    .selectDistinct({ taskId: schema.taskVersion.taskId })
    .from(schema.attempt)
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .where(and(eq(schema.attempt.studentId, userId), eq(schema.attempt.status, 'finished')));
  const doneSet = new Set(done.map((d) => d.taskId));
  const unit = await db.query.unit.findFirst({
    where: and(eq(schema.unit.grade, place.grade), eq(schema.unit.unitNo, place.unit)),
  });
  return {
    grade: place.grade,
    unit: place.unit,
    unitName: unit?.name ?? null,
    tasks: rows.map((t) => ({
      code: t.code,
      title: t.title,
      unit: t.unitNo,
      lesson: t.lesson,
      taskNo: t.taskNo,
      done: doneSet.has(t.id),
    })),
  };
}

export async function findVisibleTask(db: Db, code: string) {
  return db.query.task.findFirst({ where: and(visible, eq(schema.task.code, code)) });
}

/** Phiên bản đã xuất bản mới nhất của Task, và phiên bản Task Form đã xuất bản mới nhất. */
export async function pinnedVersions(db: Db, t: TaskRow) {
  const version = await db.query.taskVersion.findFirst({
    where: and(eq(schema.taskVersion.taskId, t.id), isNotNull(schema.taskVersion.publishedAt)),
    orderBy: desc(schema.taskVersion.version),
  });
  const form = await db.query.taskFormVersion.findFirst({
    where: and(eq(schema.taskFormVersion.formId, t.formId), eq(schema.taskFormVersion.status, 'published')),
    orderBy: desc(schema.taskFormVersion.version),
  });
  if (!version || !form) return null;
  return { version, form };
}

async function codeMap(db: Db) {
  const all = await db.select({ id: schema.task.id, code: schema.task.code }).from(schema.task);
  return new Map(all.map((r) => [r.id, r.code]));
}

/** Ghép tệp nội dung đầy đủ và chữ/tham số Task Form ba lớp cho một phiên bản đã ghim. */
export async function assemble(
  db: Db,
  code: string,
  version: typeof schema.taskVersion.$inferSelect,
  form: typeof schema.taskFormVersion.$inferSelect,
) {
  const doc = fromStored(code, version.content as StoredContent, await codeMap(db));
  const def = formDef(doc.form);
  const formLayer = { texts: form.texts as Record<string, string>, params: form.params as Record<string, unknown> };
  const taskLayer = { texts: doc.overrides?.texts, params: doc.overrides?.params };
  return {
    doc,
    texts: resolveFormTexts(def, formLayer, taskLayer),
    params: resolveParams(def, formLayer, taskLayer) as Record<string, unknown>,
  };
}

interface Ready {
  status: 'ready';
  task: ReturnType<typeof toPublic>;
  texts: Record<string, string>;
  params: Record<string, unknown>;
  source?: Source | undefined;
  aiSimulated?: boolean | undefined;
}
export type OpenResult = Ready | { status: 'later'; code: string; title: string } | null;

/** Bản công khai của một phiên bản đã ghép, kèm card nguồn và dấu AI giả lập. */
async function readyTask(db: Db, userId: string, a: Awaited<ReturnType<typeof assemble>>, version: typeof schema.taskVersion.$inferSelect): Promise<Ready> {
  const source = await sourceOf(db, userId, a.doc, (version.content as StoredContent).link?.from);
  const aiSimulated = formDef(a.doc.form).grading === 'rubric' ? (await serviceConfig(db)).sources.ai === 'simulated' : undefined;
  return { status: 'ready', task: toPublic(a.doc), texts: a.texts, params: a.params, source, aiSimulated };
}

export async function openTask(db: Db, userId: string, code: string): Promise<OpenResult> {
  const t = await findVisibleTask(db, code);
  if (!t) return null;
  if (!SUPPORTED_FORMS.includes(t.formId as FormId)) return { status: 'later', code: t.code, title: t.title };
  const pinned = await pinnedVersions(db, t);
  if (!pinned) return null;
  return readyTask(db, userId, await assemble(db, t.code, pinned.version, pinned.form), pinned.version);
}

/** Bắt đầu lượt mới: đóng các lượt đang mở của học sinh (B2), ghim phiên bản bài và Task Form. `reset` xóa bài đã lưu cho mã sau (Spec 3.3). */
export async function startAttempt(db: Db, userId: string, code: string, initialState: (doc: TaskDoc) => unknown, reset = false) {
  const t = await findVisibleTask(db, code);
  if (!t || !SUPPORTED_FORMS.includes(t.formId as FormId)) return null;
  const pinned = await pinnedVersions(db, t);
  if (!pinned) return null;
  const a = await assemble(db, t.code, pinned.version, pinned.form);
  const id = crypto.randomUUID();
  const now = Date.now();
  await db.batch([
    db
      .update(schema.attempt)
      .set({ status: 'abandoned', finishedAt: now })
      .where(and(eq(schema.attempt.studentId, userId), eq(schema.attempt.status, 'open'))),
    db.insert(schema.attempt).values({
      id,
      studentId: userId,
      taskVersionId: pinned.version.id,
      formVersionId: pinned.form.id,
      status: 'open',
      state: initialState(a.doc),
      startedAt: now,
    }),
    ...(reset ? [db.delete(schema.storedContent).where(and(eq(schema.storedContent.studentId, userId), eq(schema.storedContent.sourceTaskId, t.id)))] : []),
  ]);
  return id;
}

/** Lượt đang mở mới nhất của học sinh, kèm nội dung đúng phiên bản đã ghim. */
async function loadOpen(db: Db, userId: string, where: SQL | undefined) {
  const row = await db
    .select({ a: schema.attempt, v: schema.taskVersion, f: schema.taskFormVersion, t: schema.task })
    .from(schema.attempt)
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .innerJoin(schema.taskFormVersion, eq(schema.taskFormVersion.id, schema.attempt.formVersionId))
    .innerJoin(schema.task, eq(schema.task.id, schema.taskVersion.taskId))
    .where(and(eq(schema.attempt.studentId, userId), eq(schema.attempt.status, 'open'), where))
    .orderBy(desc(schema.attempt.startedAt))
    .limit(1);
  const r = row[0];
  if (!r) return null;
  const a = await assemble(db, r.t.code, r.v, r.f);
  return { attempt: r.a, version: r.v, task: r.t, ...a };
}

export const loadAttempt = (db: Db, attemptId: string, userId: string) => loadOpen(db, userId, eq(schema.attempt.id, attemptId));

/** Lượt làm dở để mở tiếp (Spec 4.5). Chưa nộp gì, bài đã ẩn hoặc gỡ thì null: không có gì để làm tiếp. */
export async function currentAttempt(db: Db, userId: string): Promise<{ attemptId: string; open: Ready; progress: Resume } | null> {
  const l = await loadOpen(db, userId, visible);
  const g = l && graderFor(l.doc.form);
  if (!l || !g || g.flow === 'save') return null;
  const progress = g.resume(l.doc.body, l.attempt.state, l);
  return progress && { attemptId: l.attempt.id, open: await readyTask(db, userId, l, l.version), progress };
}

/** Lượt đã bị yêu cầu khác ghi trước (API trả 409); không ghi gì. */
export class ConflictError extends Error {
  override name = 'ConflictError';
}

/** Ghi trạng thái, chỉ khi lượt còn mở và chưa ai ghi từ lúc đọc (`rev`). */
export async function saveState(db: Db, attempt: { id: string; rev: number }, state: unknown) {
  const r = await db
    .update(schema.attempt)
    .set({ state, rev: attempt.rev + 1 })
    .where(and(eq(schema.attempt.id, attempt.id), eq(schema.attempt.rev, attempt.rev), eq(schema.attempt.status, 'open')))
    .run();
  if (r.meta.changes !== 1) throw new ConflictError();
}

/** `rev` mới, hoặc NULL khi lượt đã bị ghi trước: cột NOT NULL làm hỏng và hoàn tác cả batch. */
const guardedRev = (rev: number) => sql<number>`CASE WHEN ${schema.attempt.rev} = ${rev} AND ${schema.attempt.status} = 'open' THEN ${rev + 1} ELSE NULL END`;

/** Mã kế tiếp trong cùng Unit theo Task ID (B10); hết Unit thì null. */
export async function nextCode(db: Db, t: TaskRow) {
  const rows = await db.query.task.findMany({
    where: and(visible, eq(schema.task.grade, t.grade), eq(schema.task.unitNo, t.unitNo)),
    orderBy: [asc(schema.task.code)],
  });
  const next = rows.find((r) => r.code > t.code);
  return next ? { code: next.code, title: next.title } : null;
}

/** Kết thúc lượt: ghi kết quả tổng, dữ liệu thô từng đơn vị (Spec 10.1) và bài lưu cho mã sau (Spec 3.3), cùng một lần. */
export async function finishAttempt(
  db: Db,
  attempt: { id: string; rev: number },
  result: unknown,
  units: UnitRecord[],
  save?: { studentId: string; taskId: string; lines: SavedLine[] },
  /** Câu lệnh ghi cùng lúc với lượt (tin báo phụ huynh). */
  extra: BatchItem<'sqlite'>[] = [],
) {
  const now = Date.now();
  const work = db.batch([
    db
      .update(schema.attempt)
      .set({ rev: guardedRev(attempt.rev), status: 'finished', finishedAt: now, result, state: null })
      .where(eq(schema.attempt.id, attempt.id)),
    ...units.map((u) =>
      db.insert(schema.attemptUnit).values({
        id: crypto.randomUUID(),
        attemptId: attempt.id,
        unitIndex: u.index,
        answers: u.answers,
        tries: u.tries,
        label: u.label,
        hintsUsed: u.hintsUsed,
        inputMode: u.inputMode,
      }),
    ),
    ...(save ? storeOps(db, save, now) : []),
    ...extra,
  ]);
  await work.catch((e: unknown) => {
    throw failsGuard(e, 'attempt.rev') ? new ConflictError() : e;
  });
}

export async function abandonAttempt(db: Db, attemptId: string, userId: string) {
  await db
    .update(schema.attempt)
    .set({ status: 'abandoned', finishedAt: Date.now() })
    .where(and(eq(schema.attempt.id, attemptId), eq(schema.attempt.studentId, userId), eq(schema.attempt.status, 'open')));
}

