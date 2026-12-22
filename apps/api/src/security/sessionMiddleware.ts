// Gắn người dùng của phiên vào yêu cầu (đọc cookie, tra D1). Quyết định quyền nằm ở policy/.
import { getCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { lookupSession } from '../domain/sessions';
import type { AppEnv } from '../env';
import { sessionCookieName } from './session';

export const sessionMiddleware = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, sessionCookieName(c.env.ENVIRONMENT));
  if (token && token.length <= 64) {
    const row = await lookupSession(c.get('db'), token);
    if (row) {
      c.set('user', {
        id: row.u.id,
        role: row.u.role,
        username: row.u.username,
        sessionId: row.s.id,
        mustChangePassword: row.u.mustChangePassword,
        totpEnabled: row.u.totpSecret !== null,
        mfaOk: row.s.mfaOk,
      });
    }
  }
  await next();
});
