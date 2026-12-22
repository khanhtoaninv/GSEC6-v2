// Route soạn bài của Admin (Spec 13.1b, 13.1c, 13.3): Kho Task, nháp, xuất bản, audio, lời sửa, xem trước. Thao tác ghi đều có audit_log.
import { Authoring } from '@gsec/content/private';
import { GradingError, hasPhrase } from '@gsec/grading';
import type { Context, Hono } from 'hono';
import { listAdminTasks, markReviewed, publishPair, publishTask, unpublishTask, type PublishResult } from '../domain/adminTasks';
import { addAudio, dropUnused } from '../domain/audioAssets';
import { createTask, saveDraft, taskDetail } from '../domain/drafts';
import { previewStep } from '../domain/preview';
import { QuotaError, ServiceError, suggestCorrections } from '../domain/services';
import { listNames, removeTask, setArchived, setLessonTitle, setUnitInfo } from '../domain/taskArchive';
import { changeTaskCode } from '../domain/tasks';
import type { AppEnv } from '../env';
import { adminPolicy } from '../policy';
import { readLimited } from '../security/body';
import { apiError, logError } from '../security/errors';
import { MAX_TASK_BYTES } from '../security/validate';
import { serviceCtx } from './attempt';
import { defineRoute } from './define';

type C = Context<AppEnv>;
const idOf = (c: C) => c.req.param('id') as string;
const actor = (c: C) => c.get('user')?.id as string;
const done = (c: C, ok: boolean) => (ok ? c.json({ ok: true }) : apiError(c, 404, 'not_found'));
const published = (c: C, r: PublishResult) => (r.ok ? c.json({ ok: true }) : r.error === 'not_found' ? apiError(c, 404, 'not_found') : apiError(c, 409, 'conflict', { issues: r.issues }));

/** Dọn tệp audio thừa. Không xóa được thì chỉ ghi lỗi: việc chính đã xong. */
const tidy = (c: C, keys: string[]) => dropUnused(c.get('db'), c.env.MEDIA, keys).catch((e: unknown) => logError(c, e));

export function authoringRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'get',
    path: '/api/admin/tasks',
    policy: adminPolicy,
    handler: async (c) => {
      const db = c.get('db');
      const [tasks, names] = await Promise.all([listAdminTasks(db, c.env.ENVIRONMENT), listNames(db)]);
      return c.json({ tasks, ...names });
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/tasks',
    policy: adminPolicy,
    body: Authoring.CreateTask,
    maxBytes: MAX_TASK_BYTES,
    handler: async (c, body) => {
      const r = await createTask(c.get('db'), body.doc, actor(c));
      if (r.ok) return c.json({ id: r.id }, 201);
      return r.error === 'duplicate' ? apiError(c, 409, 'conflict') : apiError(c, 400, 'invalid', { issues: r.issues });
    },
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/admin/tasks/:id',
    policy: adminPolicy,
    handler: async (c) => {
      const t = await taskDetail(c.get('db'), idOf(c), c.env.ENVIRONMENT);
      return t ? c.json(t) : apiError(c, 404, 'not_found');
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/tasks/:id/draft',
    policy: adminPolicy,
    body: Authoring.SaveDraft,
    maxBytes: MAX_TASK_BYTES,
    handler: async (c, body) => {
      const r = await saveDraft(c.get('db'), idOf(c), body.base, body.doc, actor(c));
      if (!r.ok) {
        if (r.error === 'invalid') return apiError(c, 400, 'invalid', { issues: r.issues });
        return r.error === 'not_found' ? apiError(c, 404, 'not_found') : apiError(c, 409, 'conflict');
      }
      await tidy(c, r.dropped);
      return c.json({ ok: true });
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/tasks/:id/publish',
    policy: adminPolicy,
    handler: async (c) => published(c, await publishTask(c.get('db'), idOf(c), c.env.ENVIRONMENT, actor(c))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/tasks/:id/publish-with/:partner',
    policy: adminPolicy,
    handler: async (c) => published(c, await publishPair(c.get('db'), idOf(c), c.req.param('partner') as string, c.env.ENVIRONMENT, actor(c))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/tasks/:id/unpublish',
    policy: adminPolicy,
    handler: async (c) => done(c, await unpublishTask(c.get('db'), idOf(c), actor(c))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/tasks/:id/reviewed',
    policy: adminPolicy,
    handler: async (c) => done(c, await markReviewed(c.get('db'), idOf(c), actor(c))),
  });

  for (const [action, archived] of [['archive', true], ['restore', false]] as const) {
    defineRoute(app, {
      method: 'post',
      path: `/api/admin/tasks/:id/${action}`,
      policy: adminPolicy,
      handler: async (c) => done(c, await setArchived(c.get('db'), idOf(c), archived, actor(c))),
    });
  }

  defineRoute(app, {
    method: 'delete',
    path: '/api/admin/tasks/:id',
    policy: adminPolicy,
    handler: async (c) => {
      const r = await removeTask(c.get('db'), idOf(c), actor(c));
      if (!r.ok) return r.error === 'not_found' ? apiError(c, 404, 'not_found') : apiError(c, 409, 'conflict', { issues: r.issues });
      await tidy(c, r.files);
      return c.json({ ok: true });
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/tasks/:id/code',
    policy: adminPolicy,
    body: Authoring.ChangeCode,
    handler: async (c, body) => {
      const r = await changeTaskCode(c.get('db'), idOf(c), body.code, actor(c));
      if (r.ok) return c.json({ ok: true });
      if (r.error === 'invalid') return apiError(c, 400, 'invalid');
      return r.error === 'not_found' ? apiError(c, 404, 'not_found') : apiError(c, 409, 'conflict');
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/tasks/:id/audio',
    policy: adminPolicy,
    handler: async (c) => {
      const bytes = await readLimited(c.req.raw.body, Authoring.MAX_AUDIO_BYTES);
      if (!bytes) return apiError(c, 400, 'invalid', { fields: ['(body)'] });
      const r = await addAudio(c.get('db'), c.env.MEDIA, idOf(c), bytes, actor(c));
      if (r === null) return apiError(c, 404, 'not_found');
      return r === 'bad_file' ? apiError(c, 400, 'invalid', { fields: ['(body)'] }) : c.json(r, 201);
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/units',
    policy: adminPolicy,
    body: Authoring.UnitInfo,
    handler: async (c, body) => done(c, await setUnitInfo(c.get('db'), body, actor(c))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/lessons',
    policy: adminPolicy,
    body: Authoring.LessonInfo,
    handler: async (c, body) => done(c, await setLessonTitle(c.get('db'), body, actor(c))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/preview',
    policy: adminPolicy,
    body: Authoring.PreviewRequest,
    maxBytes: MAX_TASK_BYTES,
    handler: async (c, body) => {
      try {
        const r = await previewStep(c.get('db'), body.doc, body.state, body.step, body.layer);
        return r.ok ? c.json({ state: r.state, reply: r.reply }) : apiError(c, 400, 'invalid', { issues: r.issues });
      } catch (e) {
        if (e instanceof GradingError) return apiError(c, 400, 'invalid');
        throw e;
      }
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/try-phrases',
    policy: adminPolicy,
    body: Authoring.TryPhrases,
    handler: (c, body) => c.json({ hits: body.groups.map((g) => g.find((p) => hasPhrase(body.text, p)) ?? null) }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/corrections',
    policy: adminPolicy,
    body: Authoring.SuggestCorrections,
    handler: async (c, body) => {
      try {
        return c.json({ corrections: await suggestCorrections(serviceCtx(c), body) });
      } catch (e) {
        if (e instanceof QuotaError) return apiError(c, 429, 'rate_limited');
        if (e instanceof ServiceError) return apiError(c, 503, 'service_down');
        throw e;
      }
    },
  });
}
