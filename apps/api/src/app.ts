// Dựng app Hono của API: lớp chặn chung và các nhóm route.
import { Hono } from 'hono';
import { drizzle } from 'drizzle-orm/d1';
import { createMiddleware } from 'hono/factory';
import * as schema from './db/schema';
import type { AppEnv } from './env';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';
import { authoringRoutes } from './routes/authoring';
import { classRoutes } from './routes/classes';
import { formRoutes } from './routes/forms';
import { healthRoutes } from './routes/health';
import { joinClassRoutes } from './routes/joinClass';
import { learningRoutes } from './routes/learning';
import { monitorRoutes } from './routes/monitor';
import { reportRoutes } from './routes/reports';
import { settingRoutes } from './routes/settings';
import { speechRoutes } from './routes/speech';
import { apiError, logError } from './security/errors';
import { securityHeaders } from './security/headers';
import { originCheck } from './security/origin';
import { sessionMiddleware } from './security/sessionMiddleware';

const context = createMiddleware<AppEnv>(async (c, next) => {
  c.set('requestId', crypto.randomUUID());
  c.set('db', drizzle(c.env.DB, { schema }));
  await next();
});

/** Dựng app API: thứ tự lớp chặn cố định, rồi các nhóm route theo thực thể. */
export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use('*', context, securityHeaders, originCheck, sessionMiddleware);
  healthRoutes(app);
  authRoutes(app);
  learningRoutes(app);
  speechRoutes(app);
  joinClassRoutes(app);
  classRoutes(app);
  reportRoutes(app);
  adminRoutes(app);
  authoringRoutes(app);
  formRoutes(app);
  settingRoutes(app);
  monitorRoutes(app);
  app.notFound((c) => apiError(c, 404, 'not_found'));
  app.onError((err, c) => {
    logError(c, err);
    return apiError(c, 500, 'internal');
  });
  return app;
}
