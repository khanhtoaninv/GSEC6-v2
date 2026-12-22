// Route học sinh: danh sách mã, mở mã, lượt làm (chấm ở máy chủ, ADR 0002). Cách chấm từng dạng: danh mục
// GRADERS của @gsec/grading; ở đây không có nhánh theo tên dạng.
import { AttemptApi, SessionApi } from '@gsec/content';
import { GradingError, graderFor } from '@gsec/grading';
import type { Hono } from 'hono';
import { abandonAttempt, listTasks, openTask, saveState, startAttempt } from '../domain/learning';
import type { AppEnv } from '../env';
import { learnerPolicy } from '../policy';
import { apiError } from '../security/errors';
import { askJudge, finishWith, withGrader } from './attempt';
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
      const r = await openTask(c.get('db'), c.get('user')?.id as string, code);
      if (!r) return apiError(c, 404, 'not_found');
      return c.json(SessionApi.OpenTask.parse(r));
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts',
    policy: learnerPolicy,
    body: SessionApi.StartRequest,
    handler: async (c, body) => {
      const init = (doc: Parameters<Parameters<typeof startAttempt>[3]>[0]) => graderFor(doc.form)?.init(doc.body) ?? null;
      const id = await startAttempt(c.get('db'), c.get('user')?.id as string, body.code, init, body.reset);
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
      withGrader(c, ['batch', 'form'], async (l, g) => {
        const { body: doc } = l.doc;
        // Biểu mẫu: `unchecked` là AI không dùng được nên học sinh xin nộp luôn; bài khác không có AI.
        const verdict = g.flow === 'form' && !body.unchecked ? await askJudge(c, l, g.plan(doc, l.attempt.state, body.answers)) : null;
        const { state, results } = g.flow === 'form' ? g.first(doc, l.attempt.state, body.answers, verdict) : g.first(doc, l.attempt.state, body.answers);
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
      withGrader(c, ['batch', 'form'], async (l, g) => {
        const args = [l.doc.body, l.attempt.state, body.item, body.answer] as const;
        const { state, ok } = g.flow === 'form' ? g.repair(...args, await askJudge(c, l, g.planRepair(...args))) : g.repair(...args);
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
      withGrader(c, ['sequence', 'rubric'], async (l, g) => {
        if (body.answer.length > (g.flow === 'rubric' ? g.maxChars : AttemptApi.TEXT_MAX.line)) throw new GradingError('Câu trả lời quá dài.');
        const args = [l.doc.body, l.attempt.state, body.item, body.answer] as const;
        const r = g.flow === 'rubric' ? g.apply(...args, body.mode, await askJudge(c, l, g.plan(...args))) : g.unit(...args, body.mode, l);
        const { state, ok, done, label } = r;
        const step = ok ? null : g.step(l.doc.body, state, l);
        const finish = done ? await finishWith(c, l, g.finish(l.doc.body, state)) : null;
        if (!done) await saveState(c.get('db'), l.attempt, state);
        return c.json(AttemptApi.UnitResponse.parse({ ...r, item: body.item, step, finish }));
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/keep',
    policy: learnerPolicy,
    body: AttemptApi.KeepRequest,
    handler: (c, body) =>
      withGrader(c, ['sequence', 'scale', 'rubric', 'form'], async (l, g) => {
        const { body: doc } = l.doc;
        const { item, unchecked } = body;
        if (g.flow === 'form') {
          const state = g.keep(l.attempt.state, item);
          const step = g.step(doc, state, l);
          const finish = step ? null : await finishWith(c, l, g.finish(doc, state));
          if (step) await saveState(c.get('db'), l.attempt, state);
          return c.json(AttemptApi.KeepResponse.parse({ item, label: 'kept', step, finish }));
        }
        if (!g.moveOn) return apiError(c, 404, 'not_found');
        if (g.flow === 'rubric' && (body.answer?.length ?? 0) > g.maxChars) throw new GradingError('Câu trả lời quá dài.');
        const skip = unchecked ? { answer: body.answer ?? '', mode: body.mode ?? 'type' } : null;
        const { state, done, ...r } = g.flow === 'rubric' ? g.moveOn(doc, l.attempt.state, item, skip) : g.moveOn(doc, l.attempt.state, item, unchecked);
        const finish = done ? await finishWith(c, l, g.finish(doc, state)) : null;
        if (!done) await saveState(c.get('db'), l.attempt, state);
        return c.json(AttemptApi.KeepResponse.parse({ ...r, item, finish }));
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
