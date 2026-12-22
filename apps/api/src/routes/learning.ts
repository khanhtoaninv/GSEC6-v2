// Route học sinh: danh sách mã, mở mã, lượt làm dạng Chọn (chấm ở máy chủ, ADR 0002).
import { ChooseApi, SessionApi } from '@gsec/content';
import type { TaskDoc } from '@gsec/content/private';
import {
  GradingError,
  currentStep,
  finishChoose,
  finishNoKey,
  firstTry,
  initChoose,
  repair,
  saveChoice,
  type ChooseBody,
  type ChooseState,
} from '@gsec/grading';
import type { Context, Hono } from 'hono';
import { z } from 'zod';
import {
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

const isChoose = (d: TaskDoc) => d.form === 'choose.matrix' || d.form === 'choose.bank';

function stepTexts(l: Loaded) {
  return {
    fallback: [l.texts['choose.hint1'] ?? '', l.texts['choose.hint2'] ?? '', l.texts['choose.hint3'] ?? ''] as const,
    viFromTry: Number(l.params.viFromTry ?? 2),
  };
}

/** Kết thúc lượt Chọn: ghi kết quả, trả card kết thúc (lúc này mới có đáp án và script). */
async function finishChooseAttempt(c: Context<AppEnv>, l: Loaded, state: ChooseState) {
  const body = l.doc.body as ChooseBody & { audio?: { segments: { label: string; start: number; end: number; script?: string }[] } };
  const core = finishChoose(body, state);
  const script = body.audio?.segments.map((s) => ({ label: s.label, start: s.start, end: s.end, text: s.script ?? '' }));
  const next = await nextCode(c.get('db'), l.task);
  const finish = ChooseApi.Finish.parse({ ...core, ...(script ? { script } : {}), next, unitDone: next === null });
  await finishAttempt(
    c.get('db'),
    l.attempt.id,
    { kind: core.kind, firstCount: core.firstCount, total: core.total },
    core.items.map((it, i) => ({
      index: i,
      answers: { first: state.first?.[i] ?? null, final: it.answer },
      tries: it.tries,
      label: it.label,
      hintsUsed: it.tries - 1,
    })),
  );
  return finish;
}

async function loadOr404(c: Context<AppEnv>) {
  return loadAttempt(c.get('db'), c.req.param('id') as string, c.get('user')?.id as string);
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
        isChoose(doc) ? initChoose(doc.body as ChooseBody) : null,
      );
      if (!id) return apiError(c, 404, 'not_found');
      return c.json(SessionApi.StartAttempt.parse({ attemptId: id }));
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/first',
    policy: learnerPolicy,
    body: ChooseApi.FirstRequest,
    handler: async (c, body) => {
      const l = await loadOr404(c);
      if (!l || !isChoose(l.doc)) return apiError(c, 404, 'not_found');
      const b = l.doc.body as ChooseBody;
      try {
        const { state, results } = firstTry(b, l.attempt.state as ChooseState, body.answers);
        const step = currentStep(b, state, stepTexts(l));
        const finish = step ? null : await finishChooseAttempt(c, l, state);
        if (step) await saveState(c.get('db'), l.attempt.id, state);
        return c.json(ChooseApi.FirstResponse.parse({ results, step, finish }));
      } catch (e) {
        if (e instanceof GradingError) return apiError(c, 400, 'invalid');
        throw e;
      }
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/repair',
    policy: learnerPolicy,
    body: ChooseApi.RepairRequest,
    handler: async (c, body) => {
      const l = await loadOr404(c);
      if (!l || !isChoose(l.doc)) return apiError(c, 404, 'not_found');
      const b = l.doc.body as ChooseBody;
      try {
        const { state, ok } = repair(b, l.attempt.state as ChooseState, body.item, body.answer);
        const step = currentStep(b, state, stepTexts(l));
        const finish = step ? null : await finishChooseAttempt(c, l, state);
        if (step) await saveState(c.get('db'), l.attempt.id, state);
        return c.json(ChooseApi.RepairResponse.parse({ ok, item: body.item, step, finish }));
      } catch (e) {
        if (e instanceof GradingError) return apiError(c, 400, 'invalid');
        throw e;
      }
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/save',
    policy: learnerPolicy,
    body: ChooseApi.SaveRequest,
    handler: async (c, body) => {
      const l = await loadOr404(c);
      if (!l || l.doc.form !== 'choose.noKey') return apiError(c, 404, 'not_found');
      try {
        const choice = saveChoice(l.doc.body, body.choice, body.other);
        const next = await nextCode(c.get('db'), l.task);
        const finish = ChooseApi.Finish.parse({ ...finishNoKey(choice), next, unitDone: next === null });
        await finishAttempt(c.get('db'), l.attempt.id, { kind: 'saved', choice }, [
          { index: 0, answers: { choice }, tries: 1, label: null, hintsUsed: 0 },
        ]);
        return c.json(finish);
      } catch (e) {
        if (e instanceof GradingError) return apiError(c, 400, 'invalid');
        throw e;
      }
    },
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
