import { Hono } from 'hono';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import type { AppEnv, Bindings, SessionUser } from '../src/env';
import { publicPolicy, rolePolicy } from '../src/policy';
import { ROUTES, defineRoute } from '../src/routes/define';
import { apiError, logError } from '../src/security/errors';
import { securityHeaders } from '../src/security/headers';
import { originCheck } from '../src/security/origin';
import { createTestDb } from './helpers/d1';

let t: Awaited<ReturnType<typeof createTestDb>>;
const env = (over: Partial<Bindings> = {}) =>
  ({ DB: t.d1, ENVIRONMENT: 'dev', ...over }) as unknown as Bindings;

beforeAll(async () => {
  t = await createTestDb();
});
afterAll(async () => t.dispose());

describe('API', () => {
  const app = createApp();

  it('GET /api/health trả ok và tên môi trường', async () => {
    const res = await app.request('/api/health', {}, env());
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, env: 'dev' });
  });

  it('gắn tiêu đề bảo mật; HSTS chỉ ngoài dev', async () => {
    const dev = await app.request('/api/health', {}, env());
    expect(dev.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
    expect(dev.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(dev.headers.get('Cache-Control')).toBe('no-store');
    expect(dev.headers.get('Strict-Transport-Security')).toBeNull();
    const prod = await app.request('/api/health', {}, env({ ENVIRONMENT: 'production' }));
    expect(prod.headers.get('Strict-Transport-Security')).toContain('max-age=');
  });

  it('route không có thì 404 JSON có mã yêu cầu', async () => {
    const res = await app.request('/api/nope', {}, env());
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string; requestId: string };
    expect(body.error).toBe('not_found');
    expect(body.requestId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('yêu cầu ghi thiếu Origin hoặc khác nguồn thì 403', async () => {
    const none = await app.request('/api/health', { method: 'POST' }, env());
    expect(none.status).toBe(403);
    const other = await app.request(
      'http://localhost/api/health',
      { method: 'POST', headers: { Origin: 'https://evil.example' } },
      env(),
    );
    expect(other.status).toBe(403);
  });

  it('yêu cầu ghi cùng nguồn hoặc trong ALLOWED_ORIGINS thì qua lớp kiểm Origin', async () => {
    const same = await app.request(
      'http://localhost/api/health',
      { method: 'POST', headers: { Origin: 'http://localhost' } },
      env(),
    );
    expect(same.status).toBe(404);
    const allowed = await app.request(
      'http://localhost/api/health',
      { method: 'POST', headers: { Origin: 'https://gv.example' } },
      env({ ALLOWED_ORIGINS: 'https://hs.example, https://gv.example' }),
    );
    expect(allowed.status).toBe(404);
  });

  it('mọi route của app đều khai báo qua defineRoute và có policy (luật 4)', () => {
    const real = app.routes.filter((r) => r.method !== 'ALL');
    expect(real.length).toBeGreaterThan(0);
    for (const r of real) {
      const found = ROUTES.find((x) => x.method.toUpperCase() === r.method && x.path === r.path);
      expect(found, `${r.method} ${r.path} thiếu policy`).toBeDefined();
      expect(found?.policy).toMatch(/^(public|role:)/);
    }
  });
});

describe('policy theo vai trò', () => {
  function appWith(user?: SessionUser) {
    const a = new Hono<AppEnv>();
    a.use('*', async (c, next) => {
      c.set('requestId', 'r1');
      if (user) c.set('user', user);
      await next();
    });
    defineRoute(a, { method: 'get', path: '/x', policy: rolePolicy(['admin']), handler: (c) => c.text('ok') });
    defineRoute(a, { method: 'get', path: '/p', policy: publicPolicy, handler: (c) => c.text('ok') });
    return a;
  }

  const dev = { ENVIRONMENT: 'dev' };
  it('chưa đăng nhập thì 401, sai vai trò thì 403, đúng vai trò thì qua', async () => {
    expect((await appWith().request('/x', {}, dev)).status).toBe(401);
    expect((await appWith({ id: 's', role: 'student' }).request('/x', {}, dev)).status).toBe(403);
    expect((await appWith({ id: 'a', role: 'admin' }).request('/x', {}, dev)).status).toBe(200);
    expect((await appWith().request('/p')).status).toBe(200);
  });
  it('còn phải đổi mật khẩu thì 403', async () => {
    const res = await appWith({ id: 'a', role: 'admin', mustChangePassword: true }).request('/x', {}, dev);
    expect(await res.json()).toMatchObject({ error: 'must_change_password' });
  });
  it('Admin ngoài dev phải bật TOTP và phiên đã qua TOTP; thiếu môi trường thì coi như production', async () => {
    const prod = { ENVIRONMENT: 'production' };
    expect((await appWith({ id: 'a', role: 'admin' }).request('/x', {}, prod)).status).toBe(403);
    expect((await appWith({ id: 'a', role: 'admin' }).request('/x')).status).toBe(403);
    const ok = appWith({ id: 'a', role: 'admin', totpEnabled: true, mfaOk: true });
    expect((await ok.request('/x', {}, prod)).status).toBe(200);
  });
});

describe('xử lý lỗi', () => {
  it('lỗi bất ngờ trả 500 và log không có dữ liệu người dùng', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const a = new Hono<AppEnv>();
    a.use('*', async (c, next) => {
      c.set('requestId', 'r2');
      await next();
    }, securityHeaders, originCheck);
    a.get('/boom', () => {
      throw new Error('mật khẩu của Lan là 123');
    });
    a.onError((err, c) => {
      logError(c, err);
      return apiError(c, 500, 'internal');
    });
    const res = await a.request('/boom?name=Lan', {}, { ENVIRONMENT: 'dev' });
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'internal', requestId: 'r2' });
    const logged = String(spy.mock.calls[0]?.[0]);
    expect(logged).toContain('"path":"/boom"');
    expect(logged).not.toContain('Lan');
    expect(logged).not.toContain('123');
    spy.mockRestore();
  });

  it('log lỗi không phải Error ghi kiểu dữ liệu', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const a = new Hono<AppEnv>();
    a.get('/x', (c) => {
      logError(c, 'chuỗi');
      return c.text('ok');
    });
    await a.request('/x');
    expect(String(spy.mock.calls[0]?.[0])).toContain('"name":"string"');
    spy.mockRestore();
  });
});
