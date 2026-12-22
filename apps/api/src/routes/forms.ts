// Route trang Task Form và Kho nội dung phụ của Admin (Spec 13.1 mục 4, 13.1c).
import { FormId } from '@gsec/content';
import { FormApi } from '@gsec/content/private';
import type { Context, Hono } from 'hono';
import { listExtras } from '../domain/extras';
import { formDetail, listForms, publishForm, saveForm, type FormResult } from '../domain/forms';
import type { AppEnv } from '../env';
import { adminPolicy } from '../policy';
import { apiError } from '../security/errors';
import { MAX_TASK_BYTES } from '../security/validate';
import { defineRoute } from './define';

type C = Context<AppEnv>;
const actor = (c: C) => c.get('user')?.id as string;
/** Dạng trong đường dẫn; không phải một trong 14 dạng thì 404. */
async function withForm(c: C, run: (id: FormId) => Promise<Response>): Promise<Response> {
  const id = FormId.safeParse(c.req.param('form'));
  return id.success ? run(id.data) : apiError(c, 404, 'not_found');
}
function done(c: C, r: FormResult): Response {
  if (r.ok) return c.json({ ok: true });
  return r.error === 'conflict' ? apiError(c, 409, 'conflict') : apiError(c, 400, 'invalid', { issues: r.issues });
}

export function formRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, { method: 'get', path: '/api/admin/forms', policy: adminPolicy, handler: async (c) => c.json({ forms: await listForms(c.get('db')) }) });

  defineRoute(app, { method: 'get', path: '/api/admin/forms/:form', policy: adminPolicy, handler: (c) => withForm(c, async (id) => c.json(await formDetail(c.get('db'), id))) });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/forms/:form/draft',
    policy: adminPolicy,
    body: FormApi.SaveForm,
    maxBytes: MAX_TASK_BYTES,
    handler: (c, { version, rev, texts, params }) => withForm(c, async (id) => done(c, await saveForm(c.get('db'), id, { version, rev }, { texts, params }, actor(c)))),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/forms/:form/publish',
    policy: adminPolicy,
    body: FormApi.PublishForm,
    handler: (c, base) => withForm(c, async (id) => done(c, await publishForm(c.get('db'), id, base, actor(c)))),
  });

  defineRoute(app, { method: 'get', path: '/api/admin/extras', policy: adminPolicy, handler: async (c) => c.json({ tasks: await listExtras(c.get('db')) }) });
}
