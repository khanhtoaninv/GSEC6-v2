// Route đăng nhập, đăng xuất, thông tin mình, đổi mật khẩu, bật TOTP (Spec 2.2; Kế hoạch v2 mục 8.1).
import { SessionApi } from '@gsec/content';
import type { Context, Hono } from 'hono';
import { deleteCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import {
  afterLogin,
  changePassword,
  displayName,
  enableTotp,
  findByLogin,
  getUser,
  normalizeLogin,
  setTotpPending,
  type UserRow,
} from '../domain/accounts';
import { auditInsert } from '../domain/audit';
import { createSession, deleteOtherSessions, deleteSession, markMfa } from '../domain/sessions';
import { editedChatTexts } from '../domain/settings';
import type { AppEnv } from '../env';
import { adminMfaMissing, adminSetupPolicy, publicPolicy, signedInPolicy } from '../policy';
import { apiError } from '../security/errors';
import { decryptField, encryptField, requireDataKey } from '../security/fieldCrypto';
import { RULES, limit } from '../security/limiter';
import { checkPasswordPolicy, hashPassword, needsRehash, verifyPassword } from '../security/password';
import { sessionCookieName, sessionCookieOptions } from '../security/session';
import { newTotpSecret, otpauthUri, verifyTotp } from '../security/totp';
import { defineRoute } from './define';

/** Băm giả để đăng nhập sai tên tốn cùng thời gian như sai mật khẩu (không lộ tên tồn tại). */
let dummyHash: Promise<string> | undefined;
const dummy = () => (dummyHash ??= hashPassword('gsec-dummy-password'));

async function meOf(c: Context<AppEnv>, u: UserRow, mfaOk: boolean) {
  const chatTexts = await editedChatTexts(c.get('db'));
  return SessionApi.Me.parse({
    id: u.id,
    username: u.username,
    role: u.role,
    displayName: await displayName(c.get('db'), u),
    mustChangePassword: u.mustChangePassword,
    totpRequired: adminMfaMissing(c, { id: u.id, role: u.role, totpEnabled: u.totpSecret !== null, mfaOk }),
    ...(Object.keys(chatTexts).length ? { chatTexts } : {}),
  });
}

export function authRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'post',
    path: '/api/auth/login',
    policy: publicPolicy,
    body: SessionApi.LoginRequest,
    handler: async (c, body) => {
      const db = c.get('db');
      const userKey = `login:user:${normalizeLogin(body.login)}`;
      const ipKey = `login:ip:${c.req.header('CF-Connecting-IP') ?? 'local'}`;
      const ns = c.env.LIMITER;
      // Giữ chỗ một lần thử trước khi kiểm mật khẩu; không phải lần sai thì trả lại.
      const byUser = await limit(ns, userKey, 'try', RULES.loginByUser);
      if (!byUser.allowed) return apiError(c, 429, 'rate_limited', { retryAfterMs: byUser.retryAfterMs });
      const undoUser = () => limit(ns, userKey, 'undo', RULES.loginByUser);
      const byIp = await limit(ns, ipKey, 'try', RULES.loginByIp);
      if (!byIp.allowed) {
        await undoUser();
        return apiError(c, 429, 'rate_limited', { retryAfterMs: byIp.retryAfterMs });
      }
      const undoIp = () => limit(ns, ipKey, 'undo', RULES.loginByIp);
      const u = await findByLogin(db, body.login);
      const ok = u ? u.status === 'active' && (await verifyPassword(body.password, u.passwordHash)) : await verifyPassword(body.password, await dummy());
      const fail = async (code: 'invalid_login' | 'invalid_totp') => {
        await auditInsert(db, { actorId: null, action: 'auth.loginFailed', targetType: 'user', targetId: u?.id ?? 'unknown' }, Date.now());
        return apiError(c, 401, code);
      };
      if (!u || !ok) return fail('invalid_login');
      let mfaOk = false;
      if (u.totpSecret) {
        if (!body.totp) {
          await Promise.all([undoUser(), undoIp()]);
          return apiError(c, 401, 'totp_required');
        }
        const secret = await decryptField(u.totpSecret, requireDataKey(c.env));
        const step = await verifyTotp(secret, body.totp, Date.now(), u.totpLastStep);
        if (step === null) return fail('invalid_totp');
        await afterLogin(db, u.id, { totpLastStep: step });
        mfaOk = true;
      }
      await Promise.all([limit(ns, userKey, 'reset', RULES.loginByUser), undoIp()]);
      if (needsRehash(u.passwordHash)) {
        await afterLogin(db, u.id, { passwordHash: await hashPassword(body.password) });
      }
      const s = await createSession(db, u.id, mfaOk);
      setCookie(c, sessionCookieName(c.env.ENVIRONMENT), s.token, sessionCookieOptions(c.env.ENVIRONMENT));
      return c.json(await meOf(c, u, mfaOk));
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/auth/logout',
    policy: signedInPolicy,
    handler: async (c) => {
      await deleteSession(c.get('db'), c.get('user')?.sessionId as string);
      deleteCookie(c, sessionCookieName(c.env.ENVIRONMENT), sessionCookieOptions(c.env.ENVIRONMENT));
      return c.json({ ok: true });
    },
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/me',
    policy: signedInPolicy,
    handler: async (c) => {
      const me = c.get('user');
      const u = (await getUser(c.get('db'), me?.id as string)) as UserRow;
      return c.json(await meOf(c, u, me?.mfaOk ?? false));
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/auth/password',
    policy: signedInPolicy,
    body: SessionApi.ChangePasswordRequest,
    handler: async (c, body) => {
      const db = c.get('db');
      const me = c.get('user');
      const u = (await getUser(db, me?.id as string)) as UserRow;
      // Chiếm được phiên vẫn không dò được mật khẩu hiện tại (T2).
      const key = `password:user:${u.id}`;
      const tries = await limit(c.env.LIMITER, key, 'try', RULES.passwordChange);
      if (!tries.allowed) return apiError(c, 429, 'rate_limited', { retryAfterMs: tries.retryAfterMs });
      if (!(await verifyPassword(body.current, u.passwordHash))) return apiError(c, 401, 'invalid_login');
      await limit(c.env.LIMITER, key, 'reset', RULES.passwordChange);
      const problems = checkPasswordPolicy(body.next, u.role);
      if (body.next === body.current) problems.push('same');
      if (problems.length) return apiError(c, 400, 'weak_password', { problems });
      await changePassword(db, u.id, await hashPassword(body.next));
      await deleteOtherSessions(db, u.id, me?.sessionId as string);
      return c.json(await meOf(c, { ...u, mustChangePassword: false }, me?.mfaOk ?? false));
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/totp/setup',
    policy: adminSetupPolicy,
    handler: async (c) => {
      const db = c.get('db');
      const me = c.get('user');
      const u = (await getUser(db, me?.id as string)) as UserRow;
      if (u.totpSecret) return apiError(c, 409, 'conflict');
      const secret = newTotpSecret();
      const stored = await encryptField(secret, requireDataKey(c.env));
      await setTotpPending(db, u.id, stored);
      return c.json({ secret, uri: otpauthUri(secret, u.username) });
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/totp/enable',
    policy: adminSetupPolicy,
    body: z.object({ code: z.string().regex(/^\d{6}$/) }),
    handler: async (c, body) => {
      const db = c.get('db');
      const me = c.get('user');
      const u = (await getUser(db, me?.id as string)) as UserRow;
      if (!u.totpPending) return apiError(c, 409, 'conflict');
      const secret = await decryptField(u.totpPending, requireDataKey(c.env));
      const step = await verifyTotp(secret, body.code, Date.now(), null);
      if (step === null) return apiError(c, 400, 'invalid_totp');
      await enableTotp(db, u.id, u.totpPending, step);
      await markMfa(db, me?.sessionId as string);
      return c.json({ ok: true });
    },
  });
}
