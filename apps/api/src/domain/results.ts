// Kết quả của một lớp cho giáo viên (Spec 10.4; Q2, Q3 của GĐ4): chỉ học sinh đang ở lớp, chỉ bài thuộc khối của lớp.
import { formDef, type FormId, type ResultSummary } from '@gsec/content';
import { formModule } from '@gsec/content/private';
import { alias } from 'drizzle-orm/sqlite-core';
import { and, asc, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import { listMembers, memberIds, type ClassRow } from './classes';
import type { Db } from './db';
import { visible } from './learning';
import type { StoredContent } from './links';
import { recordingsOf } from './recordings';

type Label = NonNullable<Extract<ResultSummary, { kind: 'open' }>['label']>;

/** Từ chưa ổn nhất tới ổn nhất: nhãn của cả bài mở là nhãn của phần cần chú ý nhất. */
const WEAKEST: readonly Label[] = ['practise', 'kept', 'notChecked', 'fourthPlus', 'third', 'second', 'improved', 'ready', 'first'];

/** Gọn một lượt đã xong. Bài mở chỉ còn nhãn, kể cả Hỏi–đáp có đếm câu (B7). */
export function summaryOf(formId: string, result: unknown, labels: string | null): ResultSummary | null {
  const r = result as { kind?: string; firstCount?: number; total?: number; average?: number } | null;
  if (!r?.kind) return null;
  if (r.kind === 'saved') return { kind: 'saved' };
  if (formDef(formId as FormId).base === 'open') {
    const found = labels?.split(',') ?? [];
    return { kind: 'open', label: WEAKEST.find((l) => found.includes(l)) ?? null };
  }
  if (r.kind === 'scale') return { kind: 'scale', average: r.average ?? null };
  return { kind: 'scored', first: r.firstCount ?? 0, total: r.total ?? 0 };
}

/** Các Unit của khối có bài đã xuất bản và Unit đang xem: Unit được chọn, không thì Unit mới nhất (Spec 10.4a mục 6a). */
async function unitChoice(db: Db, grade: number, asked: number | null) {
  const units = await db
    .select({ unit: schema.task.unitNo, name: schema.unit.name })
    .from(schema.task)
    .leftJoin(schema.unit, and(eq(schema.unit.grade, schema.task.grade), eq(schema.unit.unitNo, schema.task.unitNo)))
    .where(and(visible, eq(schema.task.grade, grade)))
    .groupBy(schema.task.unitNo)
    .orderBy(asc(schema.task.unitNo));
  return { units, unit: units.some((u) => u.unit === asked) ? asked : (units.at(-1)?.unit ?? null) };
}

export function groupBy<T>(rows: readonly T[], keyOf: (row: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const r of rows) {
    const list = out.get(keyOf(r));
    if (list) list.push(r);
    else out.set(keyOf(r), [r]);
  }
  return out;
}

export const inUnit = (grade: number, unit: number) => and(eq(schema.task.grade, grade), eq(schema.task.unitNo, unit));

/** Nhãn từng phần của lượt, chỉ cần cho bài mở. */
const unitLabels = sql<string | null>`CASE WHEN ${schema.task.formId} LIKE 'open.%' THEN (SELECT group_concat(u.label) FROM attempt_unit u WHERE u.attempt_id = ${schema.attempt.id}) END`;

export const selectAttempts = (db: Db) =>
  db
    .select({
      id: schema.attempt.id,
      studentId: schema.attempt.studentId,
      taskId: schema.task.id,
      formId: schema.task.formId,
      code: schema.task.code,
      title: schema.task.title,
      status: schema.attempt.status,
      startedAt: schema.attempt.startedAt,
      finishedAt: schema.attempt.finishedAt,
      result: schema.attempt.result,
      labels: unitLabels,
    })
    .from(schema.attempt)
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .innerJoin(schema.task, eq(schema.task.id, schema.taskVersion.taskId));

const headOf = (a: Awaited<ReturnType<typeof selectAttempts>>[number]) => ({
  id: a.id,
  code: a.code,
  title: a.title,
  status: a.status,
  startedAt: a.startedAt,
  finishedAt: a.finishedAt,
  result: a.status === 'finished' ? summaryOf(a.formId, a.result, a.labels) : null,
});

/** Bảng học sinh × mã của một Unit. */
export async function classProgress(db: Db, k: ClassRow, asked: number | null) {
  const { unit, units } = await unitChoice(db, k.grade, asked);
  const members = await listMembers(db, k.id);
  if (unit === null) return { unit, units, tasks: [], students: members.map((m) => ({ ...m, cells: [] })) };
  const tasks = await db.query.task.findMany({ where: and(visible, inUnit(k.grade, unit)), orderBy: asc(schema.task.code) });
  const attempts = await selectAttempts(db)
    .where(and(inArray(schema.attempt.studentId, memberIds(db, k.id)), inUnit(k.grade, unit)))
    .orderBy(asc(schema.attempt.startedAt));
  const byCell = groupBy(attempts, (a) => `${a.studentId}/${a.taskId}`);
  const cell = (studentId: string, taskId: string) => {
    const all = byCell.get(`${studentId}/${taskId}`) ?? [];
    const done = all.filter((a) => a.status === 'finished');
    const last = done.at(-1);
    const status: 'none' | 'started' | 'done' = last ? 'done' : all.length ? 'started' : 'none';
    return { status, runs: done.length, result: last ? headOf(last).result : null };
  };
  return {
    unit,
    units,
    tasks: tasks.map((t) => ({ code: t.code, title: t.title, lesson: t.lesson })),
    students: members.map((m) => ({ ...m, cells: tasks.map((t) => cell(m.id, t.id)) })),
  };
}

/** Bản đã xuất bản mới nhất của mọi bài trong Unit, theo id bài. */
async function currentContents(db: Db, grade: number, unit: number) {
  const rows = await db
    .select({ taskId: schema.task.id, content: schema.taskVersion.content })
    .from(schema.taskVersion)
    .innerJoin(schema.task, eq(schema.task.id, schema.taskVersion.taskId))
    .where(and(inUnit(grade, unit), isNotNull(schema.taskVersion.publishedAt)))
    .orderBy(asc(schema.taskVersion.version));
  return new Map(rows.map((r) => [r.taskId, r.content as StoredContent]));
}

const textsOf = (c: StoredContent | undefined) => (c ? formModule(c.form).unitTexts(c.body) : []);

/**
 * Câu sai nhiều (Q3): lượt hoàn thành **đầu tiên** của từng học sinh, đếm em không đúng ngay lần đầu ở từng câu.
 * Câu chưa chấm được (Not checked) và bài không chấm thì bỏ qua. Chữ của câu lấy theo bản đang xuất bản.
 */
export async function classMistakes(db: Db, k: ClassRow, asked: number | null) {
  const { unit, units } = await unitChoice(db, k.grade, asked);
  if (unit === null) return { unit, units, tasks: [] };
  const a2 = alias(schema.attempt, 'a2');
  const v2 = alias(schema.taskVersion, 'v2');
  const firstRun = db
    .select({ id: a2.id })
    .from(a2)
    .innerJoin(v2, eq(v2.id, a2.taskVersionId))
    .where(and(eq(a2.studentId, schema.attempt.studentId), eq(v2.taskId, schema.taskVersion.taskId), eq(a2.status, 'finished')))
    .orderBy(asc(a2.finishedAt))
    .limit(1);
  const rows = await db
    .select({
      taskId: schema.task.id,
      code: schema.task.code,
      title: schema.task.title,
      index: schema.attemptUnit.unitIndex,
      students: sql<number>`count(*)`,
      missed: sql<number>`sum(${schema.attemptUnit.label} NOT IN ('first', 'ready'))`,
    })
    .from(schema.attemptUnit)
    .innerJoin(schema.attempt, eq(schema.attempt.id, schema.attemptUnit.attemptId))
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .innerJoin(schema.task, eq(schema.task.id, schema.taskVersion.taskId))
    .where(
      and(
        inArray(schema.attempt.studentId, memberIds(db, k.id)),
        inUnit(k.grade, unit),
        eq(schema.attempt.id, firstRun),
        sql`${schema.attemptUnit.label} <> 'notChecked'`,
      ),
    )
    .groupBy(schema.task.id, schema.attemptUnit.unitIndex)
    .orderBy(asc(schema.task.code), asc(schema.attemptUnit.unitIndex));
  const contents = await currentContents(db, k.grade, unit);
  const tasks = [...groupBy(rows, (r) => r.taskId)].flatMap(([taskId, list]) => {
    const texts = textsOf(contents.get(taskId));
    const items = list
      .filter((r) => r.missed > 0)
      .map((r) => ({ n: r.index + 1, text: texts[r.index] ?? '', students: r.students, missed: r.missed }))
      .sort((a, b) => b.missed / b.students - a.missed / a.students || a.n - b.n);
    const { code, title } = list[0] as (typeof list)[number];
    return items.length ? [{ code, title, items }] : [];
  });
  return { unit, units, tasks };
}

/** Các lượt làm của một học sinh trong Unit, mới nhất trước. */
export async function studentWork(db: Db, k: ClassRow, studentId: string, asked: number | null) {
  const { unit, units } = await unitChoice(db, k.grade, asked);
  if (unit === null) return { unit, units, attempts: [] };
  const attempts = await selectAttempts(db)
    .where(and(eq(schema.attempt.studentId, studentId), inUnit(k.grade, unit)))
    .orderBy(desc(schema.attempt.startedAt))
    .limit(300);
  return { unit, units, attempts: attempts.map(headOf) };
}

const asText = (a: unknown): string | null => {
  if (Array.isArray(a)) return a.map((x) => asText(x) ?? '').join(' / ');
  if (typeof a === 'string') return a;
  return a !== null && typeof a === 'object' && 'text' in a ? asText(a.text) : null;
};

/** Các lần trả lời đã ghi của một câu: đủ mọi lần nếu có, không thì lần đầu và lần cuối. */
export function answersOf(raw: unknown): { answers: string[]; score?: number } {
  const a = (raw ?? {}) as { first?: unknown; final?: unknown; all?: unknown; choice?: unknown; score?: unknown };
  const all = (Array.isArray(a.all) ? a.all : [a.first, a.final, a.choice]).map(asText).filter((x): x is string => x !== null && x !== '');
  const answers = Array.isArray(a.all) ? all : [...new Set(all)];
  return { answers, ...(typeof a.score === 'number' ? { score: a.score } : {}) };
}

/** Một lượt làm của học sinh, kèm chữ của từng câu theo đúng phiên bản đã làm. Lượt ngoài khối của lớp thì null. */
export async function attemptWork(db: Db, k: ClassRow, studentId: string, attemptId: string) {
  const rows = await selectAttempts(db)
    .where(and(eq(schema.attempt.id, attemptId), eq(schema.attempt.studentId, studentId), eq(schema.task.grade, k.grade)))
    .limit(1);
  const a = rows[0];
  if (!a) return null;
  const pinned = await db
    .select({ content: schema.taskVersion.content })
    .from(schema.attempt)
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .where(eq(schema.attempt.id, attemptId))
    .limit(1);
  const texts = textsOf(pinned[0]?.content as StoredContent | undefined);
  const units = await db.query.attemptUnit.findMany({ where: eq(schema.attemptUnit.attemptId, attemptId), orderBy: asc(schema.attemptUnit.unitIndex) });
  const recordings = await recordingsOf(db, attemptId);
  return {
    ...headOf(a),
    criteria: (a.result as { criteria?: unknown } | null)?.criteria,
    items: units.map((u) => ({
      n: u.unitIndex + 1,
      text: texts[u.unitIndex] ?? '',
      ...answersOf(u.answers),
      label: u.label,
      tries: u.tries,
      hintsUsed: u.hintsUsed,
      inputMode: u.inputMode,
      recordingMs: recordings.get(u.unitIndex),
    })),
  };
}
