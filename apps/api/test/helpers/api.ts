// Dựng API thật trên D1 thử (đã nạp nội dung) để test route: Durable Object Limiter chạy trong bộ nhớ.
import { TaskDoc } from '@gsec/content/private';
import { loadContent } from '../../../../tools/lib/content';
import { createApp } from '../../src/app';
import * as schema from '../../src/db/schema';
import { createAccount } from '../../src/domain/accounts';
import { buildSeed } from '../../src/domain/seed';
import type { AppEnvName, Bindings, Role } from '../../src/env';
import { Limiter } from '../../src/security/limiter';
import { createTestDb } from './d1';

/**
 * Namespace Durable Object giả: mỗi khóa một `Limiter` thật với kho trong bộ nhớ. Yêu cầu tới cùng một khóa chạy
 * lần lượt, như cổng vào (input gate) của Durable Object thật: lệnh sau đợi lệnh trước đọc và ghi xong kho.
 */
export function memoryLimiter(now: () => number = Date.now) {
  const objects = new Map<string, Limiter>();
  const queues = new Map<string, Promise<unknown>>();
  const ns = {
    idFromName: (name: string) => name,
    get: (name: string) => {
      let o = objects.get(name);
      if (!o) {
        const data = new Map<string, unknown>();
        const storage = {
          get: async <T>(k: string) => data.get(k) as T | undefined,
          put: async <T>(k: string, v: T) => void data.set(k, v),
          delete: async (k: string) => data.delete(k),
        };
        o = new Limiter({ storage }, undefined, now);
        objects.set(name, o);
      }
      const obj = o;
      return {
        fetch(url: string, init?: RequestInit) {
          const run = (queues.get(name) ?? Promise.resolve()).then(() => obj.fetch(new Request(url, init)));
          queues.set(name, run.catch(() => undefined));
          return run;
        },
      };
    },
  };
  return ns as unknown as DurableObjectNamespace;
}

/** R2 giả trong bộ nhớ: đủ `put`, `get`, `delete` mà API dùng. */
export function memoryBucket() {
  const files = new Map<string, Uint8Array>();
  const bucket = {
    put: async (key: string, value: Uint8Array) => void files.set(key, value.slice()),
    get: async (key: string) => {
      const f = files.get(key);
      return f ? { body: new Response(f as unknown as BodyInit).body, size: f.byteLength } : null;
    },
    delete: async (keys: string | string[]) => [keys].flat().forEach((k) => files.delete(k)),
  };
  return { files, bucket: bucket as unknown as R2Bucket };
}

export const docs = loadContent().map((f) => TaskDoc.parse(f.data));
export const docOf = (code: string) => docs.find((d) => d.code === code) as TaskDoc;

export async function createHarness() {
  const t = await createTestDb();
  const rows = buildSeed(docs, Date.now(), 'dev');
  await t.db.insert(schema.unit).values(rows.units);
  for (const r of rows.tasks) await t.db.insert(schema.task).values(r);
  for (const r of rows.versions) await t.db.insert(schema.taskVersion).values(r);
  for (const r of rows.formVersions) await t.db.insert(schema.taskFormVersion).values(r);
  const app = createApp();
  let limiter = memoryLimiter();
  const { files, bucket: media } = memoryBucket();

  const env = (over: Partial<Bindings> = {}) =>
    ({ DB: t.d1, ENVIRONMENT: 'dev' as AppEnvName, LIMITER: limiter, MEDIA: media, ...over }) as unknown as Bindings;

  /** Gọi API như trình duyệt cùng nguồn; `cookie` là cookie phiên đã có. */
  async function call(method: string, path: string, opts: { body?: unknown; raw?: Uint8Array | ReadableStream; cookie?: string; env?: Partial<Bindings>; ip?: string } = {}) {
    const headers: Record<string, string> = { Origin: 'http://localhost' };
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    if (opts.raw !== undefined) headers['Content-Type'] = 'audio/wav';
    if (opts.cookie) headers.Cookie = opts.cookie;
    if (opts.ip) headers['CF-Connecting-IP'] = opts.ip;
    const res = await app.request(
      `http://localhost${path}`,
      { method, headers, ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}), ...(opts.raw !== undefined ? ({ body: opts.raw, duplex: 'half' } as RequestInit) : {}) },
      env(opts.env),
    );
    const audio = res.headers.get('Content-Type')?.startsWith('audio/') ?? false;
    const text = await res.text();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- thân JSON tùy route, test tự kiểm
    return { status: res.status, headers: res.headers, text, json: (text && !audio ? JSON.parse(text) : null) as Record<string, any> };
  }

  async function user(role: Role, username: string, password: string, opts: { changed?: boolean; fullName?: string } = {}) {
    const r = await createAccount(t.db, { role, username, tempPassword: password, fullName: opts.fullName }, null);
    if (!r.ok) throw new Error('trùng tên');
    if (opts.changed !== false) {
      await t.d1.prepare('UPDATE user SET must_change_password = 0 WHERE id = ?').bind(r.id).run();
    }
    return r.id;
  }

  /** Đăng nhập, trả cookie phiên dạng `tên=giá trị`. */
  async function login(username: string, password: string, extra: { totp?: string; env?: Partial<Bindings> } = {}) {
    const r = await call('POST', '/api/auth/login', { body: { login: username, password, ...extra }, ...(extra.env ? { env: extra.env } : {}) });
    const set = r.headers.get('Set-Cookie') ?? '';
    return { ...r, cookie: set.split(';')[0] ?? '' };
  }

  return {
    ...t,
    app,
    env,
    call,
    user,
    login,
    /** Tệp đang nằm trên R2 giả, theo khóa. */
    files,
    media,
    resetLimiter: (now?: () => number) => {
      limiter = memoryLimiter(now);
    },
  };
}
export type Harness = Awaited<ReturnType<typeof createHarness>>;
