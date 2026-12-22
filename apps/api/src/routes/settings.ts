// Route màn Cấu hình của Admin (Spec 13.1 mục 5). Khóa dịch vụ không nằm ở đây: chỉ đặt bằng `wrangler secret put`.
import { SettingsApi } from '@gsec/content/private';
import type { Hono } from 'hono';
import { saveSetting, settingsView } from '../domain/settings';
import type { AppEnv } from '../env';
import { adminPolicy } from '../policy';
import { apiError } from '../security/errors';
import { defineRoute } from './define';

export function settingRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, { method: 'get', path: '/api/admin/settings', policy: adminPolicy, handler: async (c) => c.json(await settingsView(c.get('db'))) });

  defineRoute(app, {
    method: 'post',
    path: '/api/admin/settings',
    policy: adminPolicy,
    body: SettingsApi.SaveSetting,
    handler: async (c, body) => {
      const r = await saveSetting(c.get('db'), body, c.get('user')?.id as string);
      if (r.ok) return c.json({ ok: true });
      return r.error === 'conflict' ? apiError(c, 409, 'conflict') : apiError(c, 400, 'invalid', { issues: r.issues });
    },
  });
}
