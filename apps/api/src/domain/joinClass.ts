// Nghiệp vụ vào lớp phía học sinh (Spec 10.4a): lời mời, mã lớp, chấp nhận, từ chối. Chỉ học sinh tự chấp nhận mới vào lớp.
import { and, desc, eq, isNull } from 'drizzle-orm';
import * as schema from '../db/schema';
import { auditInsert } from './audit';
import { studentCount } from './classes';
import type { Db } from './db';

const card = {
  id: schema.klass.id,
  name: schema.klass.name,
  grade: schema.klass.grade,
  teacher: schema.user.displayName,
  students: studentCount,
};

/** Lớp đang ở và lời mời đang chờ, mới nhất trước. */
export async function myClasses(db: Db, studentId: string) {
  const classes = await db
    .select(card)
    .from(schema.enrollment)
    .innerJoin(schema.klass, eq(schema.klass.id, schema.enrollment.classId))
    .innerJoin(schema.user, eq(schema.user.id, schema.klass.teacherId))
    .where(and(eq(schema.enrollment.studentId, studentId), isNull(schema.enrollment.leftAt), isNull(schema.klass.archivedAt)))
    .orderBy(desc(schema.enrollment.joinedAt));
  const invites = await db
    .select({ ...card, id: schema.invite.id })
    .from(schema.invite)
    .innerJoin(schema.klass, eq(schema.klass.id, schema.invite.classId))
    .innerJoin(schema.user, eq(schema.user.id, schema.klass.teacherId))
    .where(and(eq(schema.invite.studentId, studentId), eq(schema.invite.status, 'pending'), isNull(schema.klass.archivedAt)))
    .orderBy(desc(schema.invite.createdAt));
  return { classes, invites };
}

async function isIn(db: Db, classId: string, studentId: string) {
  const row = await db.query.enrollment.findFirst({
    where: and(eq(schema.enrollment.classId, classId), eq(schema.enrollment.studentId, studentId), isNull(schema.enrollment.leftAt)),
  });
  return row !== undefined;
}

/** Thẻ xem trước theo mã lớp đã chuẩn hóa. */
export async function classByCode(db: Db, joinCode: string, studentId: string) {
  const rows = await db
    .select(card)
    .from(schema.klass)
    .innerJoin(schema.user, eq(schema.user.id, schema.klass.teacherId))
    .where(and(eq(schema.klass.joinCode, joinCode), isNull(schema.klass.archivedAt)))
    .limit(1);
  const k = rows[0];
  if (!k) return null;
  const invite = await db.query.invite.findFirst({
    where: and(eq(schema.invite.classId, k.id), eq(schema.invite.studentId, studentId), eq(schema.invite.status, 'pending')),
  });
  return { ...k, joined: await isIn(db, k.id, studentId), inviteId: invite?.id ?? null };
}

/** Vào lớp (vào lại được sau khi rời) và khép mọi lời mời đang chờ của lớp đó. Đang ở lớp rồi thì false. */
export async function joinClass(db: Db, classId: string, studentId: string, via: 'code' | 'invite', now = Date.now()): Promise<boolean> {
  if (await isIn(db, classId, studentId)) return false;
  await db.batch([
    db
      .insert(schema.enrollment)
      .values({ id: crypto.randomUUID(), classId, studentId, joinedAt: now })
      .onConflictDoUpdate({ target: [schema.enrollment.classId, schema.enrollment.studentId], set: { joinedAt: now, leftAt: null } }),
    db
      .update(schema.invite)
      .set({ status: 'accepted', respondedAt: now })
      .where(and(eq(schema.invite.classId, classId), eq(schema.invite.studentId, studentId), eq(schema.invite.status, 'pending'))),
    auditInsert(db, { actorId: studentId, action: 'class.join', targetType: 'class', targetId: classId, detail: { via } }, now),
  ]);
  return true;
}

/** Trả lời một lời mời của chính học sinh; lời mời không còn chờ thì false. */
export async function answerInvite(db: Db, inviteId: string, studentId: string, accept: boolean, now = Date.now()): Promise<boolean> {
  const mine = and(eq(schema.invite.id, inviteId), eq(schema.invite.studentId, studentId), eq(schema.invite.status, 'pending'));
  const row = await db.query.invite.findFirst({ where: mine });
  if (!row) return false;
  if (accept) return joinClass(db, row.classId, studentId, 'invite', now);
  await db.batch([
    db.update(schema.invite).set({ status: 'declined', respondedAt: now }).where(mine),
    auditInsert(db, { actorId: studentId, action: 'class.inviteDecline', targetType: 'class', targetId: row.classId, detail: { invite: inviteId } }, now),
  ]);
  return true;
}

/** Ghi một lần nhập sai mã lớp (Spec 10.4a: đếm theo tài khoản, ghi nhật ký). Không ghi mã đã nhập. */
export async function noteWrongCode(db: Db, studentId: string, now = Date.now()) {
  await auditInsert(db, { actorId: studentId, action: 'class.codeFailed', targetType: 'user', targetId: studentId }, now);
}
