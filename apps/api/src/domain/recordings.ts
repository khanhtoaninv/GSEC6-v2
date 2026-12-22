// Bản ghi âm của học sinh (Spec 11.1, 15; T5; Q4 của GĐ4): chỉ lưu khi phụ huynh đồng ý, bản cuối của mỗi câu, tối đa 1 năm.
import { and, eq, gt, inArray, isNull, lte, or } from 'drizzle-orm';
import * as schema from '../db/schema';
import { auditInsert } from './audit';
import type { Db } from './db';

export const KEEP_MS = 365 * 24 * 3_600_000;

const consented = eq(schema.studentProfile.recordingConsent, true);

/**
 * Lưu bản ghi vừa chấm hoặc vừa chuyển thành chữ; thu lại cùng câu thì đè bản cũ.
 * Ghi dòng trước, tệp sau: tệp nào trên R2 cũng có dòng trỏ tới nên việc xóa quá hạn không bỏ sót.
 */
export async function keepRecording(
  db: Db,
  media: R2Bucket,
  a: { attemptId: string; studentId: string; item: number; wav: Uint8Array; durationMs: number },
  now = Date.now(),
): Promise<void> {
  const profile = await db.query.studentProfile.findFirst({ where: and(eq(schema.studentProfile.userId, a.studentId), consented) });
  if (!profile) return;
  const r2Key = `rec/${a.attemptId}/${a.item}.wav`;
  const fresh = { r2Key, durationMs: a.durationMs, createdAt: now, expiresAt: now + KEEP_MS };
  await db
    .insert(schema.recording)
    .values({ id: crypto.randomUUID(), attemptId: a.attemptId, unitIndex: a.item, ...fresh })
    .onConflictDoUpdate({ target: [schema.recording.attemptId, schema.recording.unitIndex], set: fresh });
  await media.put(r2Key, a.wav, { httpMetadata: { contentType: 'audio/wav' } });
}

/** Bản ghi còn nghe được: chưa quá hạn, phụ huynh vẫn đồng ý, lượt đã làm xong. */
const playable = (now: number) => and(eq(schema.attempt.status, 'finished'), gt(schema.recording.expiresAt, now), consented);

/** Thời lượng các bản ghi nghe được của một lượt, theo số đơn vị. */
export async function recordingsOf(db: Db, attemptId: string, now = Date.now()): Promise<Map<number, number>> {
  const rows = await db
    .select({ unit: schema.recording.unitIndex, ms: schema.recording.durationMs })
    .from(schema.recording)
    .innerJoin(schema.attempt, eq(schema.attempt.id, schema.recording.attemptId))
    .innerJoin(schema.studentProfile, eq(schema.studentProfile.userId, schema.attempt.studentId))
    .where(and(eq(schema.recording.attemptId, attemptId), playable(now)));
  return new Map(rows.map((r) => [r.unit, r.ms]));
}

/** Mở một bản ghi để nghe và ghi nhật ký người nghe. Ngoài khối của lớp, không còn bản ghi hay tệp thì null. */
export async function openRecording(
  db: Db,
  media: R2Bucket,
  q: { grade: number; studentId: string; attemptId: string; unit: number; listenerId: string },
  now = Date.now(),
): Promise<R2ObjectBody | null> {
  const rows = await db
    .select({ id: schema.recording.id, r2Key: schema.recording.r2Key })
    .from(schema.recording)
    .innerJoin(schema.attempt, eq(schema.attempt.id, schema.recording.attemptId))
    .innerJoin(schema.taskVersion, eq(schema.taskVersion.id, schema.attempt.taskVersionId))
    .innerJoin(schema.task, eq(schema.task.id, schema.taskVersion.taskId))
    .innerJoin(schema.studentProfile, eq(schema.studentProfile.userId, schema.attempt.studentId))
    .where(
      and(
        eq(schema.attempt.id, q.attemptId),
        eq(schema.attempt.studentId, q.studentId),
        eq(schema.task.grade, q.grade),
        eq(schema.recording.unitIndex, q.unit),
        playable(now),
      ),
    )
    .limit(1);
  const r = rows[0];
  const file = r && (await media.get(r.r2Key));
  if (!r || !file) return null;
  await auditInsert(db, { actorId: q.listenerId, action: 'recording.listen', targetType: 'recording', targetId: r.id, detail: { studentId: q.studentId, attemptId: q.attemptId, unit: q.unit } }, now);
  return file;
}

/** D1 nhận tối đa 100 tham số một câu lệnh. */
const BATCH = 90;
const MAX_BATCHES = 50;

/**
 * Xóa bản ghi quá hạn, bản ghi của lượt bỏ dở (không ai nghe được) và của học sinh không còn đồng ý lưu.
 * Xóa tệp trước, dòng sau: lỗi giữa chừng thì lần sau xóa tiếp.
 */
export async function purgeRecordings(db: Db, media: R2Bucket, now = Date.now()): Promise<number> {
  let purged = 0;
  for (let i = 0; i < MAX_BATCHES; i++) {
    const rows = await db
      .select({ id: schema.recording.id, r2Key: schema.recording.r2Key })
      .from(schema.recording)
      .innerJoin(schema.attempt, eq(schema.attempt.id, schema.recording.attemptId))
      .leftJoin(schema.studentProfile, eq(schema.studentProfile.userId, schema.attempt.studentId))
      .where(
        or(
          lte(schema.recording.expiresAt, now),
          eq(schema.attempt.status, 'abandoned'),
          isNull(schema.studentProfile.userId),
          eq(schema.studentProfile.recordingConsent, false),
        ),
      )
      .limit(BATCH);
    if (rows.length === 0) break;
    await media.delete(rows.map((r) => r.r2Key));
    await db.delete(schema.recording).where(inArray(schema.recording.id, rows.map((r) => r.id)));
    purged += rows.length;
  }
  if (purged) await auditInsert(db, { actorId: null, action: 'recording.purge', targetType: 'recording', targetId: '*', detail: { count: purged } }, now);
  return purged;
}
