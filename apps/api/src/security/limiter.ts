/**
 * Bộ đếm giới hạn ở Durable Objects (Spec 14.1: không dùng KV vì KV không nhất quán tức thời).
 * Mỗi khóa (ví dụ `login:user:<tên>`) là một Durable Object riêng nên đếm chính xác.
 */
export interface Rule {
  /** Số lần tối đa trong một cửa sổ. */
  limit: number;
  windowMs: number;
  /** Khóa thêm sau khi chạm giới hạn; bỏ trống thì chỉ chờ hết cửa sổ. */
  lockMs?: number;
}

/** Quy tắc đã chốt (Kế hoạch v2 mục 8.1; Spec 10.4a). */
export const RULES = {
  loginByUser: { limit: 5, windowMs: 15 * 60_000, lockMs: 15 * 60_000 },
  loginByIp: { limit: 100, windowMs: 15 * 60_000 },
  classCode: { limit: 5, windowMs: 15 * 60_000, lockMs: 15 * 60_000 },
} as const satisfies Record<string, Rule>;

export interface Bucket {
  count: number;
  windowStart: number;
  lockedUntil: number;
}

export interface Verdict {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

const fresh = (now: number): Bucket => ({ count: 0, windowStart: now, lockedUntil: 0 });

function current(b: Bucket | undefined, now: number, rule: Rule): Bucket {
  if (!b) return fresh(now);
  if (b.lockedUntil > now) return b;
  if (now - b.windowStart >= rule.windowMs) return fresh(now);
  return b;
}

function verdict(b: Bucket, now: number, rule: Rule): Verdict {
  if (b.lockedUntil > now) return { allowed: false, remaining: 0, retryAfterMs: b.lockedUntil - now };
  if (b.count >= rule.limit) {
    return { allowed: false, remaining: 0, retryAfterMs: b.windowStart + rule.windowMs - now };
  }
  return { allowed: true, remaining: rule.limit - b.count, retryAfterMs: 0 };
}

/** Xem còn được phép không, không đếm. */
export function peek(b: Bucket | undefined, now: number, rule: Rule): Verdict {
  return verdict(current(b, now, rule), now, rule);
}

/** Đếm một lần (ví dụ một lần đăng nhập sai). Chạm giới hạn thì khóa `lockMs`. */
export function hit(b: Bucket | undefined, now: number, rule: Rule): { bucket: Bucket; verdict: Verdict } {
  const cur = current(b, now, rule);
  if (cur.lockedUntil > now) return { bucket: cur, verdict: verdict(cur, now, rule) };
  const next: Bucket = { ...cur, count: cur.count + 1 };
  if (next.count >= rule.limit && rule.lockMs) next.lockedUntil = now + rule.lockMs;
  return { bucket: next, verdict: verdict(next, now, rule) };
}

interface Storage {
  get<T>(key: string): Promise<T | undefined>;
  put<T>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<boolean>;
}

/** Durable Object: nhận `POST /peek|/hit|/reset` với thân `{ rule }`. */
export class Limiter {
  constructor(
    private readonly state: { storage: Storage },
    _env?: unknown,
    private readonly now: () => number = Date.now,
  ) {}

  async fetch(req: Request): Promise<Response> {
    const op = new URL(req.url).pathname.slice(1);
    if (req.method !== 'POST' || !['peek', 'hit', 'reset'].includes(op)) {
      return new Response('not found', { status: 404 });
    }
    if (op === 'reset') {
      await this.state.storage.delete('b');
      return Response.json({ allowed: true, remaining: -1, retryAfterMs: 0 } satisfies Verdict);
    }
    const { rule } = (await req.json()) as { rule: Rule };
    const b = await this.state.storage.get<Bucket>('b');
    if (op === 'peek') return Response.json(peek(b, this.now(), rule));
    const r = hit(b, this.now(), rule);
    await this.state.storage.put('b', r.bucket);
    return Response.json(r.verdict);
  }
}

/** Gọi Durable Object của một khóa. */
export async function limit(
  ns: DurableObjectNamespace,
  key: string,
  op: 'peek' | 'hit' | 'reset',
  rule: Rule,
): Promise<Verdict> {
  const stub = ns.get(ns.idFromName(key));
  const res = await stub.fetch(`https://limiter/${op}`, { method: 'POST', body: JSON.stringify({ rule }) });
  return (await res.json()) as Verdict;
}
