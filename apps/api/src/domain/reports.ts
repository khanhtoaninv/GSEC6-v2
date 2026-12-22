// Báo cáo Lesson và Unit (Spec 10.3): tính lúc xem từ các lượt đã làm, không lưu (ADR 0005).
import { lessonReportCode, unitReportCode } from '@gsec/codes';
import { formDef, type FormId, type Report } from '@gsec/content';
import { and, asc, eq, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Db } from './db';
import { visible } from './learning';
import { countedTasks } from './lessons';
import { groupBy, inUnit, selectAttempts, summaryOf } from './results';
import { dayOf, milestonesOf, streakOf } from './rewards';

/** Báo cáo của một Unit; có `lesson` thì của Lesson đó. */
export interface ReportPlace {
  grade: number;
  unit: number;
  lesson?: number | undefined;
}

const GOOD = new Set(['first', 'ready']);
/** Nhãn cần ôn (Spec 10.3): nhiều lượt, Kept, Practise later. */
const WEAK = new Set(['third', 'fourthPlus', 'kept', 'practise']);
/** Nhóm kỹ năng được khen khi có từ 3 câu và ít nhất 80% đạt ngay. */
const STRENGTH = { minUnits: 3, share: 0.8, max: 2 } as const;

interface Tally {
  good: number;
  weak: number;
  all: number;
}

/** Số câu đạt ngay và câu cần ôn của từng lượt; câu chưa chấm được thì không tính. */
async function tallies(db: Db, studentId: string, place: ReportPlace): Promise<Map<string, Tally>> {
  const rows = await db
    .select({ attemptId: schema.attemptUnit.attemptId, label: schema.attemptUnit.label, n: sql<number>`count(*)` })
    .from(schema.attemptUnit)
    .innerJoin(schema.attempt, eq(schema.attempt.id, schema.attemptUnit.attemptId))
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .innerJoin(schema.task, eq(schema.task.id, schema.taskVersion.taskId))
    .where(and(eq(schema.attempt.studentId, studentId), inUnit(place.grade, place.unit), sql`${schema.attemptUnit.label} <> 'notChecked'`))
    .groupBy(schema.attemptUnit.attemptId, schema.attemptUnit.label);
  const out = new Map<string, Tally>();
  for (const r of rows) {
    const t = out.get(r.attemptId) ?? { good: 0, weak: 0, all: 0 };
    t.all += r.n;
    if (GOOD.has(r.label ?? '')) t.good += r.n;
    if (WEAK.has(r.label ?? '')) t.weak += r.n;
    out.set(r.attemptId, t);
  }
  return out;
}

/** Mốc và chuỗi ngày tính trên mọi bài của học sinh, không riêng Unit đang xem. */
async function rewards(db: Db, studentId: string, now: number) {
  const finished = and(eq(schema.attempt.studentId, studentId), eq(schema.attempt.status, 'finished'));
  const [count] = await db
    .select({ n: sql<number>`count(DISTINCT ${schema.taskVersion.taskId})` })
    .from(schema.attempt)
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .where(finished);
  const ends = await db.select({ at: schema.attempt.finishedAt }).from(schema.attempt).where(finished);
  const days = [...new Set(ends.map((e) => dayOf(e.at ?? 0)))].sort((a, b) => b - a);
  return { milestones: milestonesOf(count?.n ?? 0), streak: streakOf(days, dayOf(now)) };
}

function strengthsOf(done: { formId: string; tally: Tally | undefined }[]): Report['strengths'] {
  const bySkill = groupBy(done, (d) => formDef(d.formId as FormId).base);
  return [...bySkill]
    .map(([skill, list]) => ({
      skill: skill as Report['strengths'][number],
      good: list.reduce((n, d) => n + (d.tally?.good ?? 0), 0),
      all: list.reduce((n, d) => n + (d.tally?.all ?? 0), 0),
    }))
    .filter((s) => s.all >= STRENGTH.minUnits && s.good / s.all >= STRENGTH.share)
    .sort((a, b) => b.good / b.all - a.good / a.all || b.all - a.all)
    .slice(0, STRENGTH.max)
    .map((s) => s.skill);
}

/** Báo cáo đầy đủ (bản giáo viên). Unit hoặc Lesson không có bài nào đã xuất bản thì null. */
export async function buildReport(db: Db, studentId: string, place: ReportPlace, now = Date.now()): Promise<Report | null> {
  const { grade, unit, lesson = null } = place;
  const all = await db.query.task.findMany({ where: and(visible, inUnit(grade, unit)), orderBy: asc(schema.task.code) });
  const scope = lesson === null ? all : all.filter((t) => t.lesson === lesson);
  if (scope.length === 0) return null;
  const [unitRow, titles, attempts, tally, extra] = await Promise.all([
    db.query.unit.findFirst({ where: and(eq(schema.unit.grade, grade), eq(schema.unit.unitNo, unit)) }),
    db.query.lessonTitle.findMany({ where: and(eq(schema.lessonTitle.grade, grade), eq(schema.lessonTitle.unitNo, unit)) }),
    selectAttempts(db)
      .where(and(eq(schema.attempt.studentId, studentId), eq(schema.attempt.status, 'finished'), inUnit(grade, unit)))
      .orderBy(asc(schema.attempt.finishedAt)),
    tallies(db, studentId, place),
    rewards(db, studentId, now),
  ]);
  const runs = groupBy(attempts, (a) => a.taskId);
  const titleOf = (n: number) => titles.find((t) => t.lesson === n)?.title ?? null;
  const progress = (tasks: typeof all) => {
    const counted = countedTasks(tasks);
    const done = counted.filter((t) => runs.has(t.id)).length;
    return { done, total: counted.length, complete: done === counted.length };
  };
  const lessons = [...groupBy(all, (t) => String(t.lesson)).values()].map((tasks) => {
    const n = tasks[0]?.lesson as number;
    return { lesson: n, title: titleOf(n), code: lessonReportCode(grade, unit, n), ...progress(tasks) };
  });
  /** Lượt xong gần nhất của từng mã trong phạm vi báo cáo. */
  const latest = scope.flatMap((t) => {
    const last = runs.get(t.id)?.at(-1);
    return last ? [{ code: t.code, title: t.title, formId: t.formId, tally: tally.get(last.id) }] : [];
  });
  // Mã `optional` không làm Unit "chưa xong", kể cả khi nằm chung Lesson với mã bắt buộc.
  const total = lesson === null ? { done: lessons.reduce((n, l) => n + l.done, 0), total: lessons.reduce((n, l) => n + l.total, 0), complete: lessons.every((l) => l.complete) } : progress(scope);
  return {
    kind: lesson === null ? 'unit' : 'lesson',
    code: lesson === null ? unitReportCode(grade, unit) : lessonReportCode(grade, unit, lesson),
    grade,
    unit,
    unitName: unitRow?.name ?? null,
    lesson,
    lessonTitle: lesson === null ? null : titleOf(lesson),
    ...total,
    lessons,
    tasks: scope.map((t) => {
      const mine = runs.get(t.id) ?? [];
      const last = mine.at(-1);
      return { code: t.code, title: t.title, lesson: t.lesson, optional: t.optional, runs: mine.length, result: last ? summaryOf(last.formId, last.result, last.labels) : null };
    }),
    strengths: strengthsOf(latest),
    review: latest
      .filter((t) => (t.tally?.weak ?? 0) > 0)
      .sort((a, b) => (b.tally?.weak ?? 0) - (a.tally?.weak ?? 0) || a.code.localeCompare(b.code))
      .map(({ code, title }) => ({ code, title })),
    ...extra,
  };
}

const STUDENT_REVIEW = 3;

/** Bản học sinh: ngắn, khích lệ; báo cáo Unit chỉ có dòng từng Lesson, mã nên làm lại tối đa 3. */
export const studentReport = (r: Report): Report => ({ ...r, tasks: r.kind === 'unit' ? [] : r.tasks, review: r.review.slice(0, STUDENT_REVIEW) });
