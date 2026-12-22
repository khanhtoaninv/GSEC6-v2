// Route màn Giám sát của Admin (Spec 13.1 mục 7) và "Báo lỗi" của học sinh (Q6 của GĐ4).
import { ProblemApi } from '@gsec/content';
import { MonitorApi } from '@gsec/content/private';
import type { Context, Hono } from 'hono';
import { dueRecordings, listAi, listAudit, listProblems, listZalo, monitorSummary } from '../domain/monitor';
import { addProblem, setProblemDone } from '../domain/problems';
import type { AppEnv } from '../env';
import { adminPolicy, learnerPolicy } from '../policy';
import { apiError } from '../security/errors';
import { defineRoute } from './define';

const me = (c: Context<AppEnv>) => c.get('user')?.id as string;

export function monitorRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'post',
    path: '/api/problems',
    policy: learnerPolicy,
    body: ProblemApi.NewProblem,
    handler: async (c, body) => {
      const v = await addProblem(c.get('db'), c.env.LIMITER, me(c), body);
      return v.allowed ? c.json(ProblemApi.ProblemSent.parse({ left: v.remaining }), 201) : apiError(c, 429, 'rate_limited', { retryAfterMs: v.retryAfterMs });
    },
  });

  const list = (name: string, run: (c: Context<AppEnv>, before: string | undefined) => Promise<object>) =>
    defineRoute(app, { method: 'get', path: `/api/admin/monitor/${name}`, policy: adminPolicy, handler: async (c) => c.json(await run(c, c.req.query('before'))) });

  list('summary', (c) => monitorSummary(c.get('db')));
  list('problems', (c, before) => listProblems(c.get('db'), { open: c.req.query('all') !== '1', before }));
  list('zalo', (c, before) => listZalo(c.get('db'), { status: MonitorApi.ZALO_STATUSES.find((s) => s === c.req.query('status')), before }));
  list('ai', (c, before) => listAi(c.get('db'), { failed: c.req.query('all') !== '1', before }));
  list('recordings', (c) => dueRecordings(c.get('db')));
  list('audit', (c, before) => listAudit(c.get('db'), { group: c.req.query('group'), before }));

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/monitor/problems/:id',
    policy: adminPolicy,
    body: MonitorApi.ProblemDone,
    handler: async (c, body) => ((await setProblemDone(c.get('db'), c.req.param('id') as string, body.done, me(c))) ? c.json({ ok: true }) : apiError(c, 404, 'not_found')),
  });
}
