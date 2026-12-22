// Nghiệp vụ lớp học phía giáo viên (Spec 10.4a): lớp, mã lớp, học sinh trong lớp, lời mời.
// Hàm ở đây không tự kiểm quyền: route phải lấy lớp qua policy/classes.
import { newClassCode } from '@gsec/codes';
import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import { findByLogin, normalizeLogin } from './accounts';
import { auditInsert } from './audit';
import type { Db } from './db';

// Hai câu đếm này trỏ `class.id` của câu ngoài: chỉ dùng trong câu có JOIN, vì câu một bảng thì drizzle bỏ tên bảng.
export const studentCount = sql<number>`(SELECT count(*) FROM enrollment e WHERE e.class_id = ${schema.klass.id} AND e.left_at IS NULL)`;
const pendingCount = sql<number>`(SELECT count(*) FROM invite i WHERE i.class_id = ${schema.klass.id} AND i.status = 'pending')`;

const selectClasses = (db: Db) =>
  db
    .select({
      id: schema.klass.id,
      teacherId: schema.klass.teacherId,
      name: schema.klass.name,
      grade: schema.klass.grade,
      joinCode: schema.klass.joinCode,
      teacher: schema.user.displayName,
      students: studentCount,
      pending: pendingCount,
    })
    .from(schema.klass)
    .innerJoin(schema.user, eq(schema.user.id, schema.klass.teacherId));

export type ClassRow = Awaited<ReturnType<typeof listClasses>>[number];

/** Lớp của một giáo viên; `teacherId` null là mọi lớp (Admin). */
export async function listClasses(db: Db, teacherId: string | null) {
  return selectClasses(db)
    .where(and(isNull(schema.klass.archivedAt), teacherId === null ? undefined : eq(schema.klass.teacherId, teacherId)))
    .orderBy(asc(schema.klass.grade), asc(schema.klass.name));
}

export async function getClass(db: Db, id: string): Promise<ClassRow | undefined> {
  const rows = await selectClasses(db)
    .where(and(isNull(schema.klass.archivedAt), eq(schema.klass.id, id)))
    .limit(1);
  return rows[0];
}

const randomBytes = (n: number) => crypto.getRandomValues(new Uint8Array(n));

/** Tạo lớp kèm mã lớp chưa dùng. `teacherId` phải là giáo viên đang hoạt động, không thì trả null. */
export async function createClass(db: Db, a: { teacherId: string; name: string; grade: number }, actorId: string, now = Date.now()) {
  const teacher = await db.query.user.findFirst({ where: eq(schema.user.id, a.teacherId) });
  if (teacher?.role !== 'teacher' || teacher.status !== 'active') return null;
  let joinCode = newClassCode(randomBytes);
  while (await db.query.klass.findFirst({ where: eq(schema.klass.joinCode, joinCode) })) joinCode = newClassCode(randomBytes);
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(schema.klass).values({ id, teacherId: a.teacherId, name: a.name, grade: a.grade, joinCode, createdAt: now }),
    auditInsert(db, { actorId, action: 'class.create', targetType: 'class', targetId: id, detail: { grade: a.grade } }, now),
  ]);
  return id;
}

/** Đổi khối của lớp (T15): kết quả gắn theo mã nên không mất gì. */
export async function setClassGrade(db: Db, k: ClassRow, grade: number, actorId: string, now = Date.now()) {
  await db.batch([
    db.update(schema.klass).set({ grade }).where(eq(schema.klass.id, k.id)),
    auditInsert(db, { actorId, action: 'class.grade', targetType: 'class', targetId: k.id, detail: { from: k.grade, to: grade } }, now),
  ]);
}

const activeIn = (classId: string) => and(eq(schema.enrollment.classId, classId), isNull(schema.enrollment.leftAt));

/** Id học sinh đang ở lớp, để ghép vào câu truy vấn khác (D1 giới hạn số tham số nên không truyền cả danh sách). */
export const memberIds = (db: Db, classId: string) => db.select({ id: schema.enrollment.studentId }).from(schema.enrollment).where(activeIn(classId));

/** Học sinh đang ở lớp, xếp theo tên gọi (từ cuối của họ tên) kiểu Việt Nam. */
export async function listMembers(db: Db, classId: string) {
  const rows = await db
    .select({ id: schema.user.id, name: schema.studentProfile.fullName, username: schema.user.username, joinedAt: schema.enrollment.joinedAt })
    .from(schema.enrollment)
    .innerJoin(schema.user, eq(schema.user.id, schema.enrollment.studentId))
    .innerJoin(schema.studentProfile, eq(schema.studentProfile.userId, schema.user.id))
    .where(activeIn(classId));
  const vi = new Intl.Collator('vi');
  const given = (name: string) => name.trim().split(/\s+/).at(-1) ?? '';
  return rows.sort((a, b) => vi.compare(given(a.name), given(b.name)) || vi.compare(a.name, b.name));
}

export async function findMember(db: Db, classId: string, studentId: string) {
  return (await listMembers(db, classId)).find((m) => m.id === studentId);
}

export async function listInvites(db: Db, classId: string) {
  const rows = await db.query.invite.findMany({
    where: and(eq(schema.invite.classId, classId), eq(schema.invite.status, 'pending')),
    orderBy: desc(schema.invite.createdAt),
  });
  return rows.map((i) => ({ id: i.id, username: i.username ?? '', createdAt: i.createdAt }));
}

/**
 * Mời theo tên đăng nhập. Tên không có, hoặc không phải học sinh, vẫn ghi lời mời và trả `sent`: giáo viên không
 * dùng lời mời để dò tài khoản được (T11). `joined` chỉ trả cho học sinh giáo viên đã thấy trong lớp.
 */
export async function inviteStudent(db: Db, k: ClassRow, typed: string, actorId: string, now = Date.now()): Promise<'sent' | 'joined'> {
  const username = normalizeLogin(typed);
  const u = await findByLogin(db, username);
  const student = u?.role === 'student' && u.username === username ? u : undefined;
  if (student && (await findMember(db, k.id, student.id))) return 'joined';
  const waiting = await db.query.invite.findFirst({
    where: and(eq(schema.invite.classId, k.id), eq(schema.invite.username, username), eq(schema.invite.status, 'pending')),
  });
  if (waiting) return 'sent';
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(schema.invite).values({ id, classId: k.id, studentId: student?.id ?? null, username, status: 'pending', createdAt: now }),
    auditInsert(db, { actorId, action: 'class.invite', targetType: 'class', targetId: k.id, detail: { invite: id } }, now),
  ]);
  return 'sent';
}

export async function cancelInvite(db: Db, classId: string, inviteId: string, actorId: string, now = Date.now()): Promise<boolean> {
  const mine = and(eq(schema.invite.id, inviteId), eq(schema.invite.classId, classId), eq(schema.invite.status, 'pending'));
  if (!(await db.query.invite.findFirst({ where: mine }))) return false;
  await db.batch([
    db.update(schema.invite).set({ status: 'cancelled', respondedAt: now }).where(mine),
    auditInsert(db, { actorId, action: 'class.inviteCancel', targetType: 'class', targetId: classId, detail: { invite: inviteId } }, now),
  ]);
  return true;
}

/** Học sinh rời lớp hoặc bị bỏ khỏi lớp: kết quả vẫn giữ, giáo viên mất quyền xem ngay (Spec 10.4a mục 5). */
export async function endEnrollment(db: Db, classId: string, studentId: string, action: 'class.leave' | 'class.remove', actorId: string, now = Date.now()): Promise<boolean> {
  const mine = and(activeIn(classId), eq(schema.enrollment.studentId, studentId));
  if (!(await db.query.enrollment.findFirst({ where: mine }))) return false;
  await db.batch([
    db.update(schema.enrollment).set({ leftAt: now }).where(mine),
    auditInsert(db, { actorId, action, targetType: 'class', targetId: classId, detail: { student: studentId } }, now),
  ]);
  return true;
}
