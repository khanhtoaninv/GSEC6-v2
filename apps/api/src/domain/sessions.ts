// Nghiệp vụ phiên: tạo, tra theo băm token, làm mới, xóa (Kế hoạch v2 mục 8.1).
import { and, eq, ne } from 'drizzle-orm';
import * as schema from '../db/schema';
import { SESSION_MAX_MS, hashToken, newSessionToken, sessionExpired } from '../security/session';
import type { Db } from './db';

/** Chỉ ghi lại `last_seen_at` khi đã qua quãng này, đỡ ghi D1 mỗi yêu cầu. */
const TOUCH_MS = 60_000;

export async function createSession(db: Db, userId: string, mfaOk: boolean, now = Date.now()) {
  const token = newSessionToken();
  const id = crypto.randomUUID();
  await db.insert(schema.session).values({
    id,
    userId,
    tokenHash: await hashToken(token),
    createdAt: now,
    lastSeenAt: now,
    expiresAt: now + SESSION_MAX_MS,
    mfaOk,
  });
  return { id, token };
}

/** Tra phiên từ token cookie; hết hạn hoặc tài khoản bị khóa thì xóa phiên và trả null. */
export async function lookupSession(db: Db, token: string, now = Date.now()) {
  const tokenHash = await hashToken(token);
  const rows = await db
    .select({ s: schema.session, u: schema.user })
    .from(schema.session)
    .innerJoin(schema.user, eq(schema.user.id, schema.session.userId))
    .where(eq(schema.session.tokenHash, tokenHash))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  if (row.u.status !== 'active' || sessionExpired(row.s, row.u.role, now)) {
    await db.delete(schema.session).where(eq(schema.session.id, row.s.id));
    return null;
  }
  if (now - row.s.lastSeenAt > TOUCH_MS) {
    await db.update(schema.session).set({ lastSeenAt: now }).where(eq(schema.session.id, row.s.id));
  }
  return row;
}

export async function deleteSession(db: Db, id: string) {
  await db.delete(schema.session).where(eq(schema.session.id, id));
}

export async function markMfa(db: Db, id: string) {
  await db.update(schema.session).set({ mfaOk: true }).where(eq(schema.session.id, id));
}

/** Xóa mọi phiên khác của người dùng (sau khi đổi mật khẩu). */
export async function deleteOtherSessions(db: Db, userId: string, keepId: string) {
  await db.delete(schema.session).where(and(eq(schema.session.userId, userId), ne(schema.session.id, keepId)));
}
