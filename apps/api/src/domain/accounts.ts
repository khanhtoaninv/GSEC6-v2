// Nghiệp vụ tài khoản: tìm theo tên hoặc email, tạo, đặt lại mật khẩu, khóa (Spec 2.2, 13.1).
import { asc, eq, or, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Role } from '../env';
import { decryptField } from '../security/fieldCrypto';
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
  /** Chỉ học sinh. SĐT đã mã hóa (ADR 0004). */
  parentPhone?: string | undefined;
  zaloConsent?: boolean | undefined;
  recordingConsent?: boolean | undefined;
}

/** Đồng ý của phụ huynh kèm thời điểm ghi nhận (Spec 10.5, 15); rút đồng ý thì xóa thời điểm. */
const consent = (on: boolean, since: number | null | undefined, now: number) => ({ on, at: on ? (since ?? now) : null });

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
      displayName: a.role === 'student' ? null : (a.fullName ?? null),
      passwordHash: await hashPassword(a.tempPassword),
      mustChangePassword: true,
      createdAt: now,
      updatedAt: now,
    }),
    auditInsert(db, { actorId, action: 'account.create', targetType: 'user', targetId: id, detail: { role: a.role } }, now),
  ] as const;
  if (a.role === 'student') {
    const zalo = consent(a.zaloConsent ?? false, null, now);
    const rec = consent(a.recordingConsent ?? false, null, now);
    await db.batch([
      ...ops,
      db.insert(schema.studentProfile).values({
        userId: id,
        fullName: a.fullName ?? username,
        parentPhone: a.parentPhone ?? null,
        zaloConsent: zalo.on,
        zaloConsentAt: zalo.at,
        recordingConsent: rec.on,
        recordingConsentAt: rec.at,
      }),
    ]);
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

export interface ProfileChange {
  fullName: string;
  /** Chỉ học sinh: chuỗi đã mã hóa là số mới, null là xóa, bỏ trống là giữ nguyên. */
  parentPhone?: string | null | undefined;
  zaloConsent: boolean;
  recordingConsent: boolean;
}

/** Admin sửa hồ sơ. Nhật ký chỉ ghi trường nào đổi và trạng thái đồng ý, không ghi tên hay số điện thoại. */
export async function updateProfile(db: Db, userId: string, p: ProfileChange, actorId: string, now = Date.now()): Promise<boolean> {
  const u = await getUser(db, userId);
  if (!u) return false;
  const audit = (detail: Record<string, unknown>) => auditInsert(db, { actorId, action: 'account.profile', targetType: 'user', targetId: userId, detail }, now);
  if (u.role !== 'student') {
    await db.batch([db.update(schema.user).set({ displayName: p.fullName, updatedAt: now }).where(eq(schema.user.id, userId)), audit({ name: u.displayName !== p.fullName })]);
    return true;
  }
  const old = await db.query.studentProfile.findFirst({ where: eq(schema.studentProfile.userId, userId) });
  const zalo = consent(p.zaloConsent, old?.zaloConsentAt, now);
  const rec = consent(p.recordingConsent, old?.recordingConsentAt, now);
  await db.batch([
    db
      .update(schema.studentProfile)
      .set({
        fullName: p.fullName,
        ...(p.parentPhone === undefined ? {} : { parentPhone: p.parentPhone }),
        zaloConsent: zalo.on,
        zaloConsentAt: zalo.at,
        recordingConsent: rec.on,
        recordingConsentAt: rec.at,
      })
      .where(eq(schema.studentProfile.userId, userId)),
    db.update(schema.user).set({ updatedAt: now }).where(eq(schema.user.id, userId)),
    audit({ name: old?.fullName !== p.fullName, phone: p.parentPhone !== undefined, zaloConsent: zalo.on, recordingConsent: rec.on }),
  ]);
  return true;
}

/** Danh sách tài khoản. SĐT phụ huynh chỉ trả 3 số cuối, không trả cả số. */
export async function listAccounts(db: Db, dataKey: string | null) {
  const rows = await db
    .select({
      id: schema.user.id,
      role: schema.user.role,
      username: schema.user.username,
      email: schema.user.email,
      status: schema.user.status,
      mustChangePassword: schema.user.mustChangePassword,
      totpEnabled: sql<number>`${schema.user.totpSecret} is not null`,
      fullName: sql<string | null>`coalesce(${schema.studentProfile.fullName}, ${schema.user.displayName})`,
      parentPhone: schema.studentProfile.parentPhone,
      zaloConsentAt: schema.studentProfile.zaloConsentAt,
      recordingConsentAt: schema.studentProfile.recordingConsentAt,
      createdAt: schema.user.createdAt,
    })
    .from(schema.user)
    .leftJoin(schema.studentProfile, eq(schema.studentProfile.userId, schema.user.id))
    .orderBy(asc(schema.user.role), asc(schema.user.username));
  return Promise.all(
    rows.map(async ({ parentPhone, ...r }) => ({
      ...r,
      totpEnabled: Boolean(r.totpEnabled),
      phoneEnd: parentPhone === null ? null : (await decryptField(parentPhone, dataKey)).slice(-3),
    })),
  );
}

export async function displayName(db: Db, u: UserRow): Promise<string | null> {
  if (u.role !== 'student') return u.displayName;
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
