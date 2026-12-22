// Màn Giám sát (Spec 13.1 mục 7; T5): chỉ đọc. Không trả đầu ra thô của AI, số điện thoại hay nội dung tin đã gửi.
import { lessonReportCode } from '@gsec/codes';
import type { AiRow, AuditRow, DueRecordings, MonitorApi, MonitorPage, MonitorSummary, ProblemRow, ZaloRow } from '@gsec/content/private';
import { and, asc, count, desc, eq, gt, gte, isNull, like, lt, lte, ne, or, sql, type SQL } from 'drizzle-orm';
import { alias, type SQLiteColumn } from 'drizzle-orm/sqlite-core';
import * as schema from '../db/schema';
import type { Db } from './db';
import { Payload } from './notifications';
import { serviceConfig } from './settings';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Báo trước khi ghi âm hết hạn. */
const SOON = 30 * DAY;
/** Tin chờ lâu hơn mức này là việc chạy theo giờ không chạy. */
const LATE = 2 * HOUR;
const PAGE = 50;
const DUE_ROWS = 100;

/** Điều kiện của trang sau: cũ hơn dòng cuối của trang trước. Chuỗi lạ thì trả trang đầu. */
function olderThan(at: SQLiteColumn, id: SQLiteColumn, before: string | undefined): SQL | undefined {
  const m = /^(\d{1,15})\.(.{1,60})$/.exec(before ?? '');
  if (!m) return undefined;
  const t = Number(m[1]);
  return or(lt(at, t), and(eq(at, t), lt(id, m[2] as string)));
}

function pageOf<T extends { id: string; createdAt: number }>(found: T[]): MonitorPage<T> {
  const rows = found.slice(0, PAGE);
  const last = rows.at(-1);
  return { rows, next: found.length > PAGE && last ? `${last.createdAt}.${last.id}` : null };
}

export async function monitorSummary(db: Db, now = Date.now()): Promise<MonitorSummary> {
  const n = schema.notification;
  const r = schema.recording;
  const [{ sources }, zalo, late, calls, rec, problems] = await Promise.all([
    serviceConfig(db),
    db.select({ status: n.status, n: count() }).from(n).groupBy(n.status),
    db.$count(n, and(eq(n.status, 'queued'), lt(n.nextAt, now - LATE))),
    db
      .select({ service: schema.aiLog.role, calls: count(), failed: sql<number>`sum(CASE WHEN ${schema.aiLog.status} = 'ok' THEN 0 ELSE 1 END)` })
      .from(schema.aiLog)
      .where(gte(schema.aiLog.createdAt, now - DAY))
      .groupBy(schema.aiLog.role),
    db
      .select({
        total: count(),
        soon: sql<number>`coalesce(sum(CASE WHEN ${r.expiresAt} > ${now} AND ${r.expiresAt} <= ${now + SOON} THEN 1 ELSE 0 END), 0)`,
        overdue: sql<number>`coalesce(sum(CASE WHEN ${r.expiresAt} <= ${now} THEN 1 ELSE 0 END), 0)`,
      })
      .from(r),
    db.$count(schema.problemReport, isNull(schema.problemReport.doneAt)),
  ]);
  const of = (s: MonitorApi.ZaloStatus) => zalo.find((z) => z.status === s)?.n ?? 0;
  return {
    problems,
    zalo: { queued: of('queued'), sent: of('sent'), failed: of('failed'), cancelled: of('cancelled') },
    zaloSource: sources.zalo,
    zaloLate: late,
    services: calls,
    recordings: rec[0] ?? { total: 0, soon: 0, overdue: 0 },
  };
}

export async function listProblems(db: Db, q: { open: boolean; before?: string | undefined }): Promise<MonitorPage<ProblemRow>> {
  const p = schema.problemReport;
  const rows = await db
    .select({ id: p.id, username: schema.user.username, text: p.text, code: p.code, version: p.appVersion, createdAt: p.createdAt, doneAt: p.doneAt })
    .from(p)
    .innerJoin(schema.user, eq(schema.user.id, p.userId))
    .where(and(q.open ? isNull(p.doneAt) : undefined, olderThan(p.createdAt, p.id, q.before)))
    .orderBy(desc(p.createdAt), desc(p.id))
    .limit(PAGE + 1);
  return pageOf(rows);
}

function lessonOf(payload: unknown): string | null {
  const p = Payload.safeParse(payload);
  return p.success ? lessonReportCode(p.data.grade, p.data.unit, p.data.lesson) : null;
}

export async function listZalo(db: Db, q: { status?: MonitorApi.ZaloStatus | undefined; before?: string | undefined }): Promise<MonitorPage<ZaloRow>> {
  const n = schema.notification;
  const rows = await db
    .select({ id: n.id, username: schema.user.username, payload: n.payload, status: n.status, attempts: n.attempts, nextAt: n.nextAt, error: n.error, source: n.source, createdAt: n.createdAt, sentAt: n.sentAt })
    .from(n)
    .innerJoin(schema.user, eq(schema.user.id, n.studentId))
    .where(and(q.status ? eq(n.status, q.status) : undefined, olderThan(n.createdAt, n.id, q.before)))
    .orderBy(desc(n.createdAt), desc(n.id))
    .limit(PAGE + 1);
  return pageOf(rows.map(({ payload, ...row }) => ({ ...row, lesson: lessonOf(payload) })));
}

export async function listAi(db: Db, q: { failed: boolean; before?: string | undefined }): Promise<MonitorPage<AiRow>> {
  const a = schema.aiLog;
  const rows = await db
    .select({ id: a.id, service: a.role, status: a.status, model: a.model, latencyMs: a.latencyMs, createdAt: a.createdAt })
    .from(a)
    .where(and(q.failed ? ne(a.status, 'ok') : undefined, olderThan(a.createdAt, a.id, q.before)))
    .orderBy(desc(a.createdAt), desc(a.id))
    .limit(PAGE + 1);
  return pageOf(rows);
}

/** Ghi âm sẽ bị xóa trong 30 ngày tới, sớm nhất trước. Nghe thì vào Chi tiết học sinh, nơi có nhật ký nghe. */
export async function dueRecordings(db: Db, now = Date.now()): Promise<DueRecordings> {
  const r = schema.recording;
  const due = and(gt(r.expiresAt, now), lte(r.expiresAt, now + SOON));
  const rows = await db
    .select({ id: r.id, username: schema.user.username, code: schema.task.code, unitIndex: r.unitIndex, createdAt: r.createdAt, expiresAt: r.expiresAt })
    .from(r)
    .innerJoin(schema.attempt, eq(schema.attempt.id, r.attemptId))
    .innerJoin(schema.user, eq(schema.user.id, schema.attempt.studentId))
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .innerJoin(schema.task, eq(schema.task.id, schema.taskVersion.taskId))
    .where(due)
    .orderBy(asc(r.expiresAt))
    .limit(DUE_ROWS);
  return { total: await db.$count(r, due), rows: rows.map(({ unitIndex, ...x }) => ({ ...x, item: unitIndex + 1 })) };
}

/** `group`: phần trước dấu chấm của tên thao tác, ví dụ `task`. */
export async function listAudit(db: Db, q: { group?: string | undefined; before?: string | undefined }): Promise<MonitorPage<AuditRow>> {
  const a = schema.auditLog;
  const actor = alias(schema.user, 'actor');
  const target = alias(schema.user, 'target');
  const rows = await db
    .select({ id: a.id, action: a.action, actor: actor.username, target: target.username, detail: a.detail, createdAt: a.createdAt })
    .from(a)
    .leftJoin(actor, eq(actor.id, a.actorId))
    .leftJoin(target, eq(target.id, a.targetId))
    .where(and(q.group && /^[a-z]+$/.test(q.group) ? like(a.action, `${q.group}.%`) : undefined, olderThan(a.createdAt, a.id, q.before)))
    .orderBy(desc(a.createdAt), desc(a.id))
    .limit(PAGE + 1);
  return pageOf(rows.map((x) => ({ ...x, detail: x.detail as AuditRow['detail'] })));
}
