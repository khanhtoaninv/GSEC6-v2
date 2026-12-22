// Route học sinh: danh sách mã, mở mã, lượt làm (chấm ở máy chủ, ADR 0002). Cách chấm từng dạng: danh mục
// GRADERS của @gsec/grading; ở đây không có nhánh theo tên dạng.
import { AttemptApi, SessionApi } from '@gsec/content';
import { GradingError, graderFor, type FinishCore, type Grader, type UnitRecord } from '@gsec/grading';
import type { Context, Hono } from 'hono';
import { z } from 'zod';
import {
  ConflictError,
  abandonAttempt,
  finishAttempt,
  listTasks,
  loadAttempt,
  nextCode,
  openTask,
  saveState,
  startAttempt,
} from '../domain/learning';
import type { AppEnv } from '../env';
import { learnerPolicy } from '../policy';
import { apiError } from '../security/errors';
import { defineRoute } from './define';

type Loaded = NonNullable<Awaited<ReturnType<typeof loadAttempt>>>;
interface Audio {
  segments: { label: string; start: number; end: number; script?: string }[];
}

/** Kết thúc lượt: ghi kết quả, trả card kết thúc (lúc này mới có đáp án và script). */
async function finishWith(c: Context<AppEnv>, l: Loaded, { core, units }: { core: FinishCore; units: UnitRecord[] }) {
  const audio = (l.doc.body as { audio?: Audio }).audio;
  const script = audio?.segments.map((s) => ({ label: s.label, start: s.start, end: s.end, text: s.script ?? '' }));
  const next = await nextCode(c.get('db'), l.task);
  const finish = AttemptApi.Finish.parse({ ...core, ...(script ? { script } : {}), next, unitDone: next === null });
  const result = core.kind === 'saved' ? { kind: core.kind, choice: core.choice } : { kind: core.kind, firstCount: core.firstCount, total: core.total };
  await finishAttempt(c.get('db'), l.attempt, result, units);
  return finish;
}

/** Tải lượt đang mở của chính học sinh, chỉ khi dạng bài đúng khuôn của route; chấm sai thể thức trả 400,
 * lượt vừa bị yêu cầu khác ghi trả 409. */
async function withGrader<F extends Grader['flow']>(
  c: Context<AppEnv>,
  flow: F,
  run: (l: Loaded, g: Extract<Grader, { flow: F }>) => Promise<Response>,
): Promise<Response> {
  const l = await loadAttempt(c.get('db'), c.req.param('id') as string, c.get('user')?.id as string);
  const g = l && graderFor(l.doc.form);
  if (!l || g?.flow !== flow) return apiError(c, 404, 'not_found');
  try {
    return await run(l, g as Extract<Grader, { flow: F }>);
  } catch (e) {
    if (e instanceof GradingError) return apiError(c, 400, 'invalid');
    if (e instanceof ConflictError) return apiError(c, 409, 'conflict');
    throw e;
  }
}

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
      withGrader(c, 'batch', async (l, g) => {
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
      withGrader(c, 'batch', async (l, g) => {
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
      withGrader(c, 'sequence', async (l, g) => {
        const { state, ok, done, label } = g.unit(l.doc.body, l.attempt.state, body.item, body.answer, body.mode);
        const step = ok ? null : g.step(l.doc.body, state, l);
        const finish = done ? await finishWith(c, l, g.finish(l.doc.body, state)) : null;
        if (!done) await saveState(c.get('db'), l.attempt, state);
        return c.json(AttemptApi.UnitResponse.parse({ ok, item: body.item, label, step, finish }));
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/save',
    policy: learnerPolicy,
    body: AttemptApi.SaveRequest,
    handler: (c, body) =>
      withGrader(c, 'save', async (l, g) => c.json(await finishWith(c, l, g.save(l.doc.body, body.choice, body.other)))),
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
