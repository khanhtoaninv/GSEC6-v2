// Route vào lớp của học sinh (Spec 10.4a mục 3, 5, 7): xem lớp và lời mời, nhập mã, chấp nhận, từ chối, rời lớp.
import { parseClassCode } from '@gsec/codes';
import { ClassApi } from '@gsec/content';
import type { Context, Hono } from 'hono';
import { endEnrollment } from '../domain/classes';
import { answerInvite, classByCode, joinClass, myClasses, noteWrongCode } from '../domain/joinClass';
import type { AppEnv } from '../env';
import { studentPolicy } from '../policy';
import { apiError } from '../security/errors';
import { RULES, limit } from '../security/limiter';
import { defineRoute } from './define';

const me = (c: Context<AppEnv>) => c.get('user')?.id as string;
type Found = NonNullable<Awaited<ReturnType<typeof classByCode>>>;

/** Tìm lớp theo mã: sai 5 lần thì khóa nhập mã 15 phút, đếm theo tài khoản. Chuỗi không đúng dạng mã lớp không tính là một lần đoán. */
async function withCode(c: Context<AppEnv>, raw: string, run: (k: Found) => Promise<Response>): Promise<Response> {
  const code = parseClassCode(raw);
  if (!code) return apiError(c, 400, 'invalid', { fields: ['code'] });
  const key = `class:code:${me(c)}`;
  const before = await limit(c.env.LIMITER, key, 'peek', RULES.classCode);
  if (!before.allowed) return apiError(c, 429, 'rate_limited', { retryAfterMs: before.retryAfterMs });
  const k = await classByCode(c.get('db'), code, me(c));
  if (k) return run(k);
  const after = await limit(c.env.LIMITER, key, 'hit', RULES.classCode);
  await noteWrongCode(c.get('db'), me(c));
  return after.allowed ? apiError(c, 404, 'not_found', { remaining: after.remaining }) : apiError(c, 429, 'rate_limited', { retryAfterMs: after.retryAfterMs });
}

export function joinClassRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'get',
    path: '/api/my/classes',
    policy: studentPolicy,
    handler: async (c) => c.json(ClassApi.MyClasses.parse(await myClasses(c.get('db'), me(c)))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/my/classes/preview',
    policy: studentPolicy,
    body: ClassApi.ClassCodeRequest,
    handler: (c, body) => withCode(c, body.code, async (k) => c.json(ClassApi.ClassPreview.parse(k))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/my/classes/join',
    policy: studentPolicy,
    body: ClassApi.ClassCodeRequest,
    handler: (c, body) =>
      withCode(c, body.code, async (k) => ((await joinClass(c.get('db'), k.id, me(c), 'code')) ? c.json({ ok: true }) : apiError(c, 409, 'conflict'))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/my/classes/:id/leave',
    policy: studentPolicy,
    handler: async (c) => {
      const ok = await endEnrollment(c.get('db'), c.req.param('id') as string, me(c), 'class.leave', me(c));
      return ok ? c.json({ ok: true }) : apiError(c, 404, 'not_found');
    },
  });

  for (const answer of ['accept', 'decline'] as const) {
    defineRoute(app, {
      method: 'post',
      path: `/api/my/invites/:id/${answer}`,
      policy: studentPolicy,
      handler: async (c) => {
        const ok = await answerInvite(c.get('db'), c.req.param('id') as string, me(c), answer === 'accept');
        return ok ? c.json({ ok: true }) : apiError(c, 404, 'not_found');
      },
    });
  }
}
