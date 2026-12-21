import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { AppEnv } from '../env';
import { Limiter, RULES, hit, limit, peek, type Bucket } from './limiter';
import { isAllowedOrigin } from './origin';
import { MAX_JSON_BYTES, jsonBody } from './validate';

describe('kiểm Origin', () => {
  it('chỉ nhận cùng nguồn hoặc danh sách cho phép', () => {
    expect(isAllowedOrigin(undefined, 'https://hs.x/api/a')).toBe(false);
    expect(isAllowedOrigin('https://hs.x', 'https://hs.x/api/a')).toBe(true);
    expect(isAllowedOrigin('https://hs.x.evil', 'https://hs.x/api/a')).toBe(false);
    expect(isAllowedOrigin('https://gv.x', 'https://hs.x/api/a', ' https://gv.x ,')).toBe(true);
    expect(isAllowedOrigin('null', 'https://hs.x/api/a', '')).toBe(false);
  });
});

describe('giới hạn (logic)', () => {
  const rule = RULES.loginByUser;
  const run = (n: number, now = 0) => {
    let b: Bucket | undefined;
    let v = peek(b, now, rule);
    for (let i = 0; i < n; i++) ({ bucket: b, verdict: v } = hit(b, now, rule));
    return { b, v };
  };

  it('5 lần sai trong 15 phút thì khóa 15 phút', () => {
    expect(run(4).v).toEqual({ allowed: true, remaining: 1, retryAfterMs: 0 });
    const { b, v } = run(5);
    expect(v.allowed).toBe(false);
    expect(v.retryAfterMs).toBe(15 * 60_000);
    expect(peek(b, 15 * 60_000 - 1, rule).allowed).toBe(false);
    expect(peek(b, 15 * 60_000, rule)).toEqual({ allowed: true, remaining: 5, retryAfterMs: 0 });
  });
  it('đang khóa thì đếm thêm không kéo dài thời gian khóa', () => {
    const { b } = run(5);
    expect(hit(b, 60_000, rule).verdict.retryAfterMs).toBe(14 * 60_000);
  });
  it('hết cửa sổ thì đếm lại từ đầu', () => {
    const { b } = run(3);
    expect(hit(b, 15 * 60_000, rule).verdict.remaining).toBe(4);
  });
  it('quy tắc không khóa thêm thì chờ hết cửa sổ', () => {
    const r = { limit: 2, windowMs: 1000 };
    const { bucket: b } = hit(undefined, 0, r);
    const second = hit(b, 100, r);
    expect(second.verdict).toEqual({ allowed: false, remaining: 0, retryAfterMs: 900 });
    expect(second.bucket.lockedUntil).toBe(0);
  });
});

/** Durable Object với kho giả trong bộ nhớ. */
function fakeNamespace(clock: { now: number }) {
  const objects = new Map<string, Limiter>();
  const ns = {
    idFromName: (name: string) => name,
    get: (id: string) => {
      let obj = objects.get(id);
      if (!obj) {
        const data = new Map<string, unknown>();
        obj = new Limiter(
          {
            storage: {
              get: async <T>(k: string) => data.get(k) as T | undefined,
              put: async <T>(k: string, v: T) => void data.set(k, v),
              delete: async (k: string) => data.delete(k),
            },
          },
          undefined,
          () => clock.now,
        );
        objects.set(id, obj);
      }
      const o = obj;
      return { fetch: (url: string, init: RequestInit) => o.fetch(new Request(url, init)) };
    },
  };
  return ns as unknown as DurableObjectNamespace;
}

describe('Durable Object Limiter', () => {
  it('đếm riêng theo khóa; reset xóa đếm', async () => {
    const clock = { now: 0 };
    const ns = fakeNamespace(clock);
    for (let i = 0; i < 5; i++) await limit(ns, 'login:user:lan', 'hit', RULES.loginByUser);
    expect((await limit(ns, 'login:user:lan', 'peek', RULES.loginByUser)).allowed).toBe(false);
    expect((await limit(ns, 'login:user:nam', 'peek', RULES.loginByUser)).allowed).toBe(true);
    await limit(ns, 'login:user:lan', 'reset', RULES.loginByUser);
    expect((await limit(ns, 'login:user:lan', 'peek', RULES.loginByUser)).remaining).toBe(5);
  });
  it('thao tác lạ thì 404', async () => {
    const l = new Limiter({ storage: { get: async () => undefined, put: async () => undefined, delete: async () => true } });
    expect((await l.fetch(new Request('https://limiter/drop', { method: 'POST' }))).status).toBe(404);
    expect((await l.fetch(new Request('https://limiter/hit'))).status).toBe(404);
  });
});

describe('kiểm thân JSON bằng Zod', () => {
  const app = new Hono<AppEnv>();
  app.use('*', async (c, next) => {
    c.set('requestId', 'r');
    await next();
  });
  app.post('/x', jsonBody(z.object({ name: z.string().min(1) })), (c) => c.json({ got: c.get('body') }));
  const post = (body: string, headers: Record<string, string> = {}) =>
    app.request('/x', { method: 'POST', body, headers: { 'Content-Type': 'application/json', ...headers } });

  it('hợp lệ thì qua', async () => {
    expect(await (await post('{"name":"a"}')).json()).toEqual({ got: { name: 'a' } });
  });
  it('sai lược đồ thì 400, chỉ báo tên trường, không lặp giá trị', async () => {
    const res = await post('{"name":"","secret":"x"}');
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body).toEqual({ error: 'invalid', requestId: 'r', fields: ['name'] });
  });
  it('JSON hỏng hoặc quá lớn thì 400', async () => {
    expect((await post('{')).status).toBe(400);
    expect((await post('{}', { 'Content-Length': String(MAX_JSON_BYTES + 1) })).status).toBe(400);
    expect(await (await post('[]')).json()).toMatchObject({ fields: ['(body)'] });
  });
});
