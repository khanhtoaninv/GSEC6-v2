// Gọi một dịch vụ: giới hạn thời gian, thử lại một lần khi mất kết nối, kiểm lược đồ kết quả, báo lại để ghi nhật ký.
import type { z } from 'zod';
import { ServiceError, type ServiceFailure } from './errors';
import type { Reply, ServiceName } from './types';

/** Một dòng nhật ký: không có tên, bài làm hay âm thanh. */
export interface CallRecord {
  service: ServiceName;
  status: 'ok' | ServiceFailure;
  latencyMs: number;
  model: string | null;
  promptVersion: string | null;
  costMicros: number;
}

export interface RunOptions<T> {
  service: ServiceName;
  schema: z.ZodType<T>;
  timeoutMs?: number;
  now?: () => number;
}

export const TIMEOUT_MS = 20_000;
const ATTEMPTS = 2;

type Outcome<T> = { ok: true; value: T; record: CallRecord } | { ok: false; error: ServiceError; record: CallRecord };

/** Hủy yêu cầu và báo `timeout` khi quá giờ, kể cả khi dịch vụ không để ý tới tín hiệu hủy. */
async function withTimeout<T>(service: string, ms: number, call: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const ctl = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new ServiceError('timeout', service));
      ctl.abort();
    }, ms);
  });
  try {
    return await Promise.race([call(ctl.signal), late]);
  } finally {
    clearTimeout(timer);
  }
}

/** Không bao giờ ném lỗi: người gọi luôn có dòng nhật ký để ghi, thành công hay không. */
export async function runService<T>(opts: RunOptions<T>, call: (signal: AbortSignal) => Promise<Reply<T>>): Promise<Outcome<T>> {
  const { service, schema, timeoutMs = TIMEOUT_MS, now = Date.now } = opts;
  const started = now();
  const record = (status: CallRecord['status'], r?: Reply<T>): CallRecord => ({
    service,
    status,
    latencyMs: now() - started,
    model: r?.model ?? null,
    promptVersion: r?.promptVersion ?? null,
    costMicros: r?.costMicros ?? 0,
  });
  for (let attempt = 1; ; attempt++) {
    try {
      const r = await withTimeout(service, timeoutMs, call);
      const parsed = schema.safeParse(r.value);
      if (parsed.success) return { ok: true, value: parsed.data, record: record('ok', r) };
      return { ok: false, error: new ServiceError('invalid', service), record: record('invalid', r) };
    } catch (e) {
      const error = e instanceof ServiceError ? e : new ServiceError('down', service);
      // Chỉ thử lại khi mất kết nối; quá giờ mà thử lại thì học sinh phải chờ gấp đôi.
      if (error.kind !== 'down' || attempt >= ATTEMPTS) return { ok: false, error, record: record(error.kind) };
    }
  }
}
