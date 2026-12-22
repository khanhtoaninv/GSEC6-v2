// Tin Zalo cho phụ huynh (Spec 10.5; Q7 của GĐ4): xếp hàng khi học sinh xong Lesson, việc chạy theo giờ gửi và thử lại.
import { SentSchema, adapterFor, runService, type ParentMessage } from '@gsec/adapters';
import { SKILL_NAMES, fillText, type Report } from '@gsec/content';
import { resolveParentTexts } from '@gsec/content/private';
import { and, asc, eq, lte } from 'drizzle-orm';
import type { BatchItem } from 'drizzle-orm/batch';
import { z } from 'zod';
import * as schema from '../db/schema';
import { decryptField } from '../security/fieldCrypto';
import type { Db } from './db';
import { buildReport } from './reports';
import { parentTexts, serviceConfig } from './settings';

const KIND = 'lessonDone';
/** Lesson vừa xong; các con số trong tin tính lúc gửi. */
export const Payload = z.object({ grade: z.number(), unit: z.number(), lesson: z.number() });

export const MAX_ATTEMPTS = 5;
const HOUR = 3_600_000;
const PER_RUN = 50;
/** Lần lỗi thứ 1, 2, 3, 4 chờ 1, 2, 4, 8 giờ; trừ 5 phút để không lỡ lượt chạy đúng giờ. */
export const retryDelay = (attempt: number) => HOUR * 2 ** (attempt - 1) - 5 * 60_000;

const canSend = (p: { zaloConsent: boolean; parentPhone: string | null } | undefined) => Boolean(p?.zaloConsent && p.parentPhone);

/** Câu lệnh xếp một tin, ghi cùng lượt làm vừa kết thúc. Không có đồng ý hoặc không có số thì không xếp. */
export async function lessonNotice(db: Db, studentId: string, t: { grade: number; unitNo: number; lesson: number }, now = Date.now()): Promise<BatchItem<'sqlite'>[]> {
  const profile = await db.query.studentProfile.findFirst({ where: eq(schema.studentProfile.userId, studentId) });
  if (!canSend(profile)) return [];
  return [
    db
      .insert(schema.notification)
      .values({
        id: crypto.randomUUID(),
        studentId,
        kind: KIND,
        status: 'queued',
        dedupeKey: `${KIND}:${studentId}:${t.grade}-${t.unitNo}-${t.lesson}`,
        payload: { grade: t.grade, unit: t.unitNo, lesson: t.lesson } satisfies z.infer<typeof Payload>,
        nextAt: now,
        createdAt: now,
      })
      .onConflictDoNothing({ target: schema.notification.dedupeKey }),
  ];
}

/** Các ô của mẫu tin, chữ theo Cấu hình. Không có số điểm: chỉ số bài đã làm và điểm nổi bật bằng chữ (B7). */
export function messageParams(student: string, r: Report, unit: Report, texts = resolveParentTexts()): ParentMessage['params'] {
  const good = r.strengths.map((s) => SKILL_NAMES[s].vi.toLowerCase());
  return {
    student,
    lesson: fillText(texts['parent.lesson'], { lesson: r.lesson ?? '', unit: r.unit, grade: r.grade, title: r.lessonTitle ? `: ${r.lessonTitle}` : '' }),
    progress: fillText(texts['parent.progress'], { done: unit.lessons.filter((l) => l.complete).length, total: unit.lessons.length, unit: r.unit }),
    highlight: good.length ? fillText(texts['parent.good'], { skills: good.join('; ') }) : texts['parent.none'],
  };
}

async function paramsFor(db: Db, studentId: string, student: string, payload: unknown, texts: ReturnType<typeof resolveParentTexts>): Promise<ParentMessage['params'] | null> {
  const p = Payload.safeParse(payload);
  if (!p.success) return null;
  const { grade, unit, lesson } = p.data;
  const [r, u] = await Promise.all([buildReport(db, studentId, { grade, unit, lesson }), buildReport(db, studentId, { grade, unit })]);
  return r && u ? messageParams(student, r, u, texts) : null;
}

export interface SendCounts {
  sent: number;
  failed: number;
  cancelled: number;
}

/**
 * Gửi các tin đã tới giờ. Mỗi tin được "nhận việc" bằng cách tăng `attempts` trước khi gửi, nên hai lượt chạy chồng nhau
 * không gửi cùng một tin. Phụ huynh đã rút đồng ý, đã xóa số, hoặc tài khoản bị khóa thì hủy tin. Zalo đang tắt thì để nguyên hàng đợi.
 */
export async function sendNotifications(db: Db, dataKey: string | null, now = Date.now()): Promise<SendCounts> {
  const counts: SendCounts = { sent: 0, failed: 0, cancelled: 0 };
  const { sources } = await serviceConfig(db);
  if (sources.zalo === 'off') return counts;
  const texts = resolveParentTexts(await parentTexts(db));
  const n = schema.notification;
  const due = await db.query.notification.findMany({ where: and(eq(n.status, 'queued'), lte(n.nextAt, now)), orderBy: asc(n.createdAt), limit: PER_RUN });
  for (const row of due) {
    const attempt = row.attempts + 1;
    const claim = await db
      .update(n)
      .set({ attempts: attempt, nextAt: now + retryDelay(attempt) })
      .where(and(eq(n.id, row.id), eq(n.status, 'queued'), eq(n.attempts, row.attempts)))
      .run();
    if (claim.meta.changes !== 1) continue;
    const close = (set: Partial<typeof n.$inferInsert>) => db.update(n).set(set).where(eq(n.id, row.id));
    const [profile, account] = await Promise.all([
      db.query.studentProfile.findFirst({ where: eq(schema.studentProfile.userId, row.studentId) }),
      db.query.user.findFirst({ where: eq(schema.user.id, row.studentId) }),
    ]);
    if (!profile || !canSend(profile) || account?.status !== 'active') {
      await close({ status: 'cancelled', error: 'consent' });
      counts.cancelled++;
      continue;
    }
    const params = await paramsFor(db, row.studentId, profile.fullName, row.payload, texts);
    if (!params) {
      await close({ status: 'cancelled', error: 'content' });
      counts.cancelled++;
      continue;
    }
    const r = await runService({ service: 'zalo', schema: SentSchema }, async (signal) =>
      adapterFor('zalo', sources).send({ trackingId: row.id, phone: await decryptField(profile.parentPhone as string, dataKey), params }, signal),
    );
    if (r.ok) {
      const { student: _name, ...log } = params;
      await close({ status: 'sent', sentAt: now, error: null, source: sources.zalo, payload: { ...(row.payload as object), ...log } });
      counts.sent++;
      continue;
    }
    const last = attempt >= MAX_ATTEMPTS;
    await close({ error: r.error.kind, ...(last ? { status: 'failed' } : {}) });
    if (last) counts.failed++;
  }
  return counts;
}
