// Route học sinh: danh sách mã, mở mã, lượt làm (chấm ở máy chủ, ADR 0002). Cách chấm từng dạng: danh mục
// GRADERS của @gsec/grading; ở đây không có nhánh theo tên dạng.
import { AttemptApi, SessionApi } from '@gsec/content';
import { graderFor } from '@gsec/grading';
import type { Hono } from 'hono';
import { openAudio } from '../domain/audioAssets';
import { abandonAttempt, currentAttempt, listTasks, openTask, startAttempt } from '../domain/learning';
import { FLOWS, playFirst, playKeep, playRepair, playUnit } from '../domain/play';
import type { AppEnv } from '../env';
import { learnerPolicy } from '../policy';
import { apiError } from '../security/errors';
import { askJudge, finishWith, playOf, settle, withGrader } from './attempt';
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

  // Audio bài nghe (T7): học sinh chỉ tải được tệp của bản đã xuất bản. Tệp không đổi sau khi tải lên nên máy giữ lại được.
  defineRoute(app, {
    method: 'get',
    path: '/api/audio/:file',
    policy: learnerPolicy,
    handler: async (c) => {
      const f = await openAudio(c.get('db'), c.env.MEDIA, c.req.param('file') as string, c.get('user')?.role === 'admin');
      if (!f) return apiError(c, 404, 'not_found');
      return c.body(f.body, 200, { 'Content-Type': f.type, 'Cache-Control': 'private, max-age=31536000, immutable' });
    },
  });

  // Mở lại App: bài làm dở kèm phần đã nộp (Spec 4.5). Qua lược đồ công khai nên không có đáp án.
  defineRoute(app, {
    method: 'get',
    path: '/api/attempts/current',
    policy: learnerPolicy,
    handler: async (c) => c.json(SessionApi.CurrentAttempt.parse({ attempt: await currentAttempt(c.get('db'), c.get('user')?.id as string) })),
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
      withGrader(c, FLOWS.first, async (l, g) => c.json(AttemptApi.FirstResponse.parse(await settle(c, l, await playFirst(playOf(l), g, body, (ask) => askJudge(c, l, ask)))))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/repair',
    policy: learnerPolicy,
    body: AttemptApi.RepairRequest,
    handler: (c, body) =>
      withGrader(c, FLOWS.repair, async (l, g) => c.json(AttemptApi.RepairResponse.parse(await settle(c, l, await playRepair(playOf(l), g, body, (ask) => askJudge(c, l, ask)))))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/unit',
    policy: learnerPolicy,
    body: AttemptApi.UnitRequest,
    handler: (c, body) =>
      withGrader(c, FLOWS.unit, async (l, g) => c.json(AttemptApi.UnitResponse.parse(await settle(c, l, await playUnit(playOf(l), g, body, (ask) => askJudge(c, l, ask)))))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/keep',
    policy: learnerPolicy,
    body: AttemptApi.KeepRequest,
    handler: (c, body) =>
      withGrader(c, FLOWS.keep, async (l, g) => {
        const o = playKeep(playOf(l), g, body);
        return o ? c.json(AttemptApi.KeepResponse.parse(await settle(c, l, o))) : apiError(c, 404, 'not_found');
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/save',
    policy: learnerPolicy,
    body: AttemptApi.SaveRequest,
    handler: (c, body) =>
      withGrader(c, FLOWS.save, async (l, g) => c.json(await finishWith(c, l, g.save(l.doc.body, body.choice, body.other)))),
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
