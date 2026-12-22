// Nghiệp vụ tài khoản: tìm theo tên hoặc email, tạo, đặt lại mật khẩu, khóa (Spec 2.2, 13.1).
import { asc, eq, or, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Role } from '../env';
import { hashPassword } from '../security/password';
import { auditInsert } from './audit';
import type { Db } from './db';

export type UserRow = typeof schema.user.$inferSelect;

export function normalizeLogin(login: string): string {
  return login.trim().toLowerCase();
}

export async function findByLogin(db: Db, login: string): Promise<UserRow | undefined> {
  const l = normalizeLogin(login);
  return db.query.user.findFirst({ where: or(eq(schema.user.username, l), eq(schema.user.email, l)) });
}

export interface NewAccount {
  role: Role;
  username: string;
  email?: string | undefined;
  fullName?: string | undefined;
  tempPassword: string;
}

export type CreateResult = { ok: true; id: string } | { ok: false; error: 'duplicate' };

/** Tạo tài khoản (Admin, U2): mật khẩu tạm, bắt đổi ở lần đăng nhập đầu. */
export async function createAccount(db: Db, a: NewAccount, actorId: string | null, now = Date.now()): Promise<CreateResult> {
  const username = normalizeLogin(a.username);
  const email = a.email ? normalizeLogin(a.email) : null;
  const clash = await db.query.user.findFirst({
    where: email
      ? or(eq(schema.user.username, username), eq(schema.user.email, email), eq(schema.user.username, email))
      : or(eq(schema.user.username, username), eq(schema.user.email, username)),
  });
  if (clash) return { ok: false, error: 'duplicate' };
  const id = crypto.randomUUID();
  const ops = [
    db.insert(schema.user).values({
      id,
      role: a.role,
      username,
      email,
      passwordHash: await hashPassword(a.tempPassword),
      mustChangePassword: true,
      createdAt: now,
      updatedAt: now,
    }),
    auditInsert(db, { actorId, action: 'account.create', targetType: 'user', targetId: id, detail: { role: a.role } }, now),
  ] as const;
  if (a.role === 'student') {
    await db.batch([...ops, db.insert(schema.studentProfile).values({ userId: id, fullName: a.fullName ?? username })]);
  } else {
    await db.batch(ops);
  }
  return { ok: true, id };
}

/** Admin đặt lại mật khẩu tạm: bắt đổi lần sau, đăng xuất mọi phiên. */
export async function resetPassword(db: Db, userId: string, tempPassword: string, actorId: string, now = Date.now()) {
  const u = await db.query.user.findFirst({ where: eq(schema.user.id, userId) });
  if (!u) return false;
  await db.batch([
    db
      .update(schema.user)
      .set({ passwordHash: await hashPassword(tempPassword), mustChangePassword: true, updatedAt: now })
      .where(eq(schema.user.id, userId)),
    db.delete(schema.session).where(eq(schema.session.userId, userId)),
    auditInsert(db, { actorId, action: 'account.resetPassword', targetType: 'user', targetId: userId }, now),
  ]);
  return true;
}

export async function setStatus(db: Db, userId: string, status: 'active' | 'disabled', actorId: string, now = Date.now()) {
  const u = await db.query.user.findFirst({ where: eq(schema.user.id, userId) });
  if (!u) return false;
  const ops = [
    db.update(schema.user).set({ status, updatedAt: now }).where(eq(schema.user.id, userId)),
    auditInsert(db, { actorId, action: `account.${status === 'active' ? 'enable' : 'disable'}`, targetType: 'user', targetId: userId }, now),
  ] as const;
  if (status === 'disabled') await db.batch([...ops, db.delete(schema.session).where(eq(schema.session.userId, userId))]);
  else await db.batch(ops);
  return true;
}

export async function listAccounts(db: Db) {
  const rows = await db
    .select({
      id: schema.user.id,
      role: schema.user.role,
      username: schema.user.username,
      email: schema.user.email,
      status: schema.user.status,
      mustChangePassword: schema.user.mustChangePassword,
      totpEnabled: sql<number>`${schema.user.totpSecret} is not null`,
      fullName: schema.studentProfile.fullName,
      createdAt: schema.user.createdAt,
    })
    .from(schema.user)
    .leftJoin(schema.studentProfile, eq(schema.studentProfile.userId, schema.user.id))
    .orderBy(asc(schema.user.role), asc(schema.user.username));
  return rows.map((r) => ({ ...r, totpEnabled: Boolean(r.totpEnabled) }));
}

export async function displayName(db: Db, u: UserRow): Promise<string | null> {
  if (u.role !== 'student') return null;
  const p = await db.query.studentProfile.findFirst({ where: eq(schema.studentProfile.userId, u.id) });
  return p?.fullName ?? null;
}

export async function getUser(db: Db, id: string): Promise<UserRow | undefined> {
  return db.query.user.findFirst({ where: eq(schema.user.id, id) });
}

/** Sau đăng nhập đúng: lưu bước TOTP vừa dùng (chặn dùng lại), băm lại mật khẩu nếu số vòng đã cũ. */
export async function afterLogin(db: Db, id: string, update: { totpLastStep?: number; passwordHash?: string }) {
  if (Object.keys(update).length) await db.update(schema.user).set(update).where(eq(schema.user.id, id));
}

/** Học sinh/nhân viên tự đổi mật khẩu: bỏ cờ bắt đổi, ghi audit. */
export async function changePassword(db: Db, id: string, passwordHash: string, now = Date.now()) {
  await db.batch([
    db.update(schema.user).set({ passwordHash, mustChangePassword: false, updatedAt: now }).where(eq(schema.user.id, id)),
    auditInsert(db, { actorId: id, action: 'auth.passwordChanged', targetType: 'user', targetId: id }, now),
  ]);
}

/** Lưu bí mật TOTP đang chờ bật (đã mã hóa). */
export async function setTotpPending(db: Db, id: string, stored: string) {
  await db.update(schema.user).set({ totpPending: stored }).where(eq(schema.user.id, id));
}

/** Bật TOTP: bí mật chờ thành bí mật chính, ghi bước đã dùng và audit. */
export async function enableTotp(db: Db, id: string, stored: string, step: number, now = Date.now()) {
  await db.batch([
    db.update(schema.user).set({ totpSecret: stored, totpPending: null, totpLastStep: step, updatedAt: now }).where(eq(schema.user.id, id)),
    auditInsert(db, { actorId: id, action: 'auth.totpEnabled', targetType: 'user', targetId: id }, now),
  ]);
}
