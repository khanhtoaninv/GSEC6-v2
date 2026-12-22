// Route Admin tối thiểu (GĐ1): tài khoản và xuất bản bài. Mọi thao tác ghi audit_log.
import type { Hono } from 'hono';
import { z } from 'zod';
import { createAccount, getUser, listAccounts, resetPassword, setStatus } from '../domain/accounts';
import { listAdminTasks, publishTask, unpublishTask } from '../domain/adminTasks';
import type { AppEnv } from '../env';
import { adminPolicy } from '../policy';
import { apiError } from '../security/errors';
import { checkPasswordPolicy } from '../security/password';
import { defineRoute } from './define';

const username = z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9._-]+$/);
const NewAccount = z.object({
  role: z.enum(['student', 'teacher', 'admin']),
  username,
  email: z.string().trim().email().max(120).optional(),
  fullName: z.string().trim().min(1).max(80).optional(),
  tempPassword: z.string().min(1).max(200),
});

export function adminRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'get',
    path: '/api/admin/accounts',
    policy: adminPolicy,
    handler: async (c) => c.json({ accounts: await listAccounts(c.get('db')) }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/accounts',
    policy: adminPolicy,
    body: NewAccount,
    handler: async (c, body) => {
      const problems = checkPasswordPolicy(body.tempPassword, body.role);
      if (problems.length) return apiError(c, 400, 'weak_password', { problems });
      const r = await createAccount(c.get('db'), body, c.get('user')?.id as string);
      if (!r.ok) return apiError(c, 409, 'conflict');
      return c.json({ id: r.id }, 201);
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/accounts/:id/reset-password',
    policy: adminPolicy,
    body: z.object({ tempPassword: z.string().min(1).max(200) }),
    handler: async (c, body) => {
      const db = c.get('db');
      const u = await getUser(db, c.req.param('id') as string);
      if (!u) return apiError(c, 404, 'not_found');
      const problems = checkPasswordPolicy(body.tempPassword, u.role);
      if (problems.length) return apiError(c, 400, 'weak_password', { problems });
      await resetPassword(db, u.id, body.tempPassword, c.get('user')?.id as string);
      return c.json({ ok: true });
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/accounts/:id/status',
    policy: adminPolicy,
    body: z.object({ status: z.enum(['active', 'disabled']) }),
    handler: async (c, body) => {
      const id = c.req.param('id') as string;
      if (id === c.get('user')?.id) return apiError(c, 400, 'invalid');
      const ok = await setStatus(c.get('db'), id, body.status, c.get('user')?.id as string);
      return ok ? c.json({ ok: true }) : apiError(c, 404, 'not_found');
    },
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/admin/tasks',
    policy: adminPolicy,
    handler: async (c) => c.json({ tasks: await listAdminTasks(c.get('db'), c.env.ENVIRONMENT) }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/tasks/:id/publish',
    policy: adminPolicy,
    handler: async (c) => {
      const r = await publishTask(c.get('db'), c.req.param('id') as string, c.env.ENVIRONMENT, c.get('user')?.id as string);
      if (r.ok) return c.json({ ok: true });
      return r.error === 'not_found' ? apiError(c, 404, 'not_found') : apiError(c, 409, 'conflict', { issues: r.issues });
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/tasks/:id/unpublish',
    policy: adminPolicy,
    handler: async (c) => {
      const ok = await unpublishTask(c.get('db'), c.req.param('id') as string, c.get('user')?.id as string);
      return ok ? c.json({ ok: true }) : apiError(c, 404, 'not_found');
    },
  });
}
