// Route học sinh: danh sách mã, mở mã, lượt làm (chấm ở máy chủ, ADR 0002). Cách chấm từng dạng: danh mục
// GRADERS của @gsec/grading; ở đây không có nhánh theo tên dạng.
import { AttemptApi, SessionApi } from '@gsec/content';
import { graderFor } from '@gsec/grading';
import type { Hono } from 'hono';
import { z } from 'zod';
import { abandonAttempt, listTasks, openTask, saveState, startAttempt } from '../domain/learning';
import type { AppEnv } from '../env';
import { learnerPolicy } from '../policy';
import { apiError } from '../security/errors';
import { finishWith, withGrader } from './attempt';
import { defineRoute } from './define';

export function learningRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'get',
    path: '/api/tasks',
    policy: learnerPolicy,
    handler: async (c) => c.json(SessionApi.TaskList.parse(await listTasks(c.get('db'), c.get('user')?.id as string))),
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/tasks/:code',
    policy: learnerPolicy,
    handler: async (c) => {
      const code = c.req.param('code') as string;
      if (!/^\d{5}$/.test(code)) return apiError(c, 400, 'invalid');
      const r = await openTask(c.get('db'), code);
      if (!r) return apiError(c, 404, 'not_found');
      return c.json(SessionApi.OpenTask.parse(r));
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts',
    policy: learnerPolicy,
    body: z.object({ code: z.string().regex(/^\d{5}$/) }),
    handler: async (c, body) => {
      const id = await startAttempt(c.get('db'), c.get('user')?.id as string, body.code, (doc) =>
        graderFor(doc.form)?.init(doc.body) ?? null,
      );
      if (!id) return apiError(c, 404, 'not_found');
      return c.json(SessionApi.StartAttempt.parse({ attemptId: id }));
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/first',
    policy: learnerPolicy,
    body: AttemptApi.FirstRequest,
    handler: (c, body) =>
      withGrader(c, ['batch'], async (l, g) => {
        const { state, results } = g.first(l.doc.body, l.attempt.state, body.answers);
        const step = g.step(l.doc.body, state, l);
        const finish = step ? null : await finishWith(c, l, g.finish(l.doc.body, state));
        if (step) await saveState(c.get('db'), l.attempt, state);
        return c.json(AttemptApi.FirstResponse.parse({ results, step, finish }));
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/repair',
    policy: learnerPolicy,
    body: AttemptApi.RepairRequest,
    handler: (c, body) =>
      withGrader(c, ['batch'], async (l, g) => {
        const { state, ok } = g.repair(l.doc.body, l.attempt.state, body.item, body.answer);
        const step = g.step(l.doc.body, state, l);
        const finish = step ? null : await finishWith(c, l, g.finish(l.doc.body, state));
        if (step) await saveState(c.get('db'), l.attempt, state);
        return c.json(AttemptApi.RepairResponse.parse({ ok, item: body.item, step, finish }));
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/unit',
    policy: learnerPolicy,
    body: AttemptApi.UnitRequest,
    handler: (c, body) =>
      withGrader(c, ['sequence'], async (l, g) => {
        const { state, ok, done, label, note, reply } = g.unit(l.doc.body, l.attempt.state, body.item, body.answer, body.mode, l);
        const step = ok ? null : g.step(l.doc.body, state, l);
        const finish = done ? await finishWith(c, l, g.finish(l.doc.body, state)) : null;
        if (!done) await saveState(c.get('db'), l.attempt, state);
        return c.json(AttemptApi.UnitResponse.parse({ ok, item: body.item, label, step, finish, note, reply }));
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/keep',
    policy: learnerPolicy,
    body: AttemptApi.KeepRequest,
    handler: (c, body) =>
      withGrader(c, ['sequence', 'scale'], async (l, g) => {
        if (!g.moveOn) return apiError(c, 404, 'not_found');
        const { state, done, label, example, reply, score } = g.moveOn(l.doc.body, l.attempt.state, body.item, body.unchecked);
        const finish = done ? await finishWith(c, l, g.finish(l.doc.body, state)) : null;
        if (!done) await saveState(c.get('db'), l.attempt, state);
        return c.json(AttemptApi.KeepResponse.parse({ item: body.item, label, example, reply, score, finish }));
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/save',
    policy: learnerPolicy,
    body: AttemptApi.SaveRequest,
    handler: (c, body) =>
      withGrader(c, ['save'], async (l, g) => c.json(await finishWith(c, l, g.save(l.doc.body, body.choice, body.other)))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/abandon',
    policy: learnerPolicy,
    handler: async (c) => {
      await abandonAttempt(c.get('db'), c.req.param('id') as string, c.get('user')?.id as string);
      return c.json({ ok: true });
    },
  });
}
