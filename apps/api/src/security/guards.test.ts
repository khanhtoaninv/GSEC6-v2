import { Hono } from 'hono';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { AppEnv } from '../env';
import { Limiter, RULES, attempt, dailyRule, hit, limit, peek, take, undo, type Bucket } from './limiter';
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

describe('giữ chỗ lần thử (logic)', () => {
  const rule = RULES.loginByUser;
  const tries = (n: number) => {
    let b: Bucket | undefined;
    const verdicts = Array.from({ length: n }, () => {
      const r = attempt(b, 0, rule);
      b = r.bucket;
      return r.verdict;
    });
    return { b, verdicts };
  };
  it('lần thứ 5 vẫn được kiểm nhưng khóa ngay; lần thứ 6 bị từ chối và không đếm thêm', () => {
    const { b, verdicts } = tries(6);
    expect(verdicts.map((v) => v.allowed)).toEqual([true, true, true, true, true, false]);
    expect(verdicts[4]).toEqual({ allowed: true, remaining: 0, retryAfterMs: 15 * 60_000 });
    expect(b?.count).toBe(5);
  });
  it('trả lại thì gỡ khóa do chính lần đó gây ra; không âm; hết cửa sổ thì không trừ sang cửa sổ mới', () => {
    const back = undo(tries(5).b, 0, rule);
    expect(back.verdict).toEqual({ allowed: true, remaining: 1, retryAfterMs: 0 });
    expect(undo(undefined, 0, rule).bucket.count).toBe(0);
    expect(undo(tries(3).b, rule.windowMs, rule).bucket.count).toBe(0);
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
    for (let i = 0; i < 5; i++) await limit(ns, 'login:user:lan', 'try', RULES.loginByUser);
    expect((await limit(ns, 'login:user:lan', 'try', RULES.loginByUser)).allowed).toBe(false);
    expect((await limit(ns, 'login:user:nam', 'try', RULES.loginByUser)).allowed).toBe(true);
    await limit(ns, 'login:user:lan', 'reset', RULES.loginByUser);
    expect((await limit(ns, 'login:user:lan', 'try', RULES.loginByUser)).remaining).toBe(4);
    expect((await limit(ns, 'login:user:lan', 'undo', RULES.loginByUser)).remaining).toBe(5);
  });
  it('thao tác lạ thì 404', async () => {
    const l = new Limiter({ storage: { get: async () => undefined, put: async () => undefined, delete: async () => true } });
    expect((await l.fetch(new Request('https://limiter/drop', { method: 'POST' }))).status).toBe(404);
    expect((await l.fetch(new Request('https://limiter/try'))).status).toBe(404);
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
    expect((await app.request('/x', { method: 'POST' })).status).toBe(400);
  });
  it('quá cỡ mà không khai hoặc khai sai Content-Length vẫn bị chặn', async () => {
    const big = JSON.stringify({ name: 'a'.repeat(MAX_JSON_BYTES) });
    expect((await post(big)).status).toBe(400);
    expect((await post(big, { 'Content-Length': '10' })).status).toBe(400);
    expect((await post(JSON.stringify({ name: 'ữ'.repeat(1000) }))).status).toBe(200);
  });
});

describe('hạn mức theo ngày', () => {
  const rule = dailyRule(10);
  const at = (iso: string) => Date.parse(iso);
  it('tiêu tới đúng mức; không đủ thì không trừ gì; trả lại được, không âm', () => {
    const now = at('2026-12-22T03:00:00Z');
    const a = take(undefined, now, rule, 7);
    expect(a.verdict).toMatchObject({ allowed: true, remaining: 3 });
    const b = take(a.bucket, now, rule, 4);
    expect(b.verdict).toMatchObject({ allowed: false, remaining: 3 });
    expect(b.bucket.count).toBe(7);
    expect(take(b.bucket, now, rule, 3).verdict).toMatchObject({ allowed: true, remaining: 0 });
    expect(take(b.bucket, now, rule, -7).bucket.count).toBe(0);
    expect(take(undefined, now, rule, -5).bucket.count).toBe(0);
  });
  it('đếm lại lúc 0 giờ Việt Nam, không phải 24 giờ sau lần đầu', () => {
    const night = take(undefined, at('2026-12-22T16:30:00Z'), rule, 10);
    expect(take(night.bucket, at('2026-12-22T16:59:59Z'), rule, 1).verdict).toMatchObject({ allowed: false, retryAfterMs: 1000 });
    expect(take(night.bucket, at('2026-12-22T17:00:00Z'), rule, 1).verdict).toMatchObject({ allowed: true, remaining: 9 });
  });
});
