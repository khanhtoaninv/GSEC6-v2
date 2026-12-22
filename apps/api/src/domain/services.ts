// Gọi dịch vụ ngoài theo cấu hình (Kế hoạch v2 12.3 bước 3.3): nguồn và hạn mức trong `settings`, trừ hạn mức
// trước khi gọi, trả lại khi dịch vụ lỗi, ghi `ai_log` không có dữ liệu cá nhân.
import {
  ServiceError,
  TranscriptSchema,
  adapterFor,
  runService,
  type AudioInput,
  type CallRecord,
} from '@gsec/adapters';
import * as schema from '../db/schema';
import { dailyRule, limit } from '../security/limiter';
import type { Db } from './db';
import { serviceConfig, type Limits } from './settings';

/** Học sinh đã dùng hết hạn mức trong ngày (API trả 429). */
export class QuotaError extends Error {
  override name = 'QuotaError';
  constructor(readonly what: 'ai' | 'audio') {
    super(what);
  }
}

export interface Quota {
  key: string;
  limit: number;
  amount: number;
}

export const aiQuota = (l: Limits, userId: string, taskId: string): Quota[] => [
  { key: `ai:${userId}:${taskId}`, limit: l.aiPerTask, amount: 1 },
  { key: `ai:${userId}`, limit: l.aiPerDay, amount: 1 },
];
export const audioQuota = (l: Limits, userId: string, durationMs: number): Quota[] => [
  { key: `audio:${userId}`, limit: l.audioSecondsPerDay, amount: Math.ceil(durationMs / 1000) },
];

/** Trừ mọi hạn mức; một cái hết thì trả lại các cái đã trừ và ném `QuotaError`. */
export async function takeQuota(ns: DurableObjectNamespace, quotas: Quota[], what: QuotaError['what']): Promise<() => Promise<void>> {
  const taken: Quota[] = [];
  const giveBack = async () => {
    await Promise.all(taken.map((q) => limit(ns, q.key, 'take', dailyRule(q.limit), -q.amount)));
  };
  for (const q of quotas) {
    const v = await limit(ns, q.key, 'take', dailyRule(q.limit), q.amount);
    if (!v.allowed) {
      await giveBack();
      throw new QuotaError(what);
    }
    taken.push(q);
  }
  return giveBack;
}

/** Mã ẩn danh của một lượt làm: băm một chiều từ id lượt, không suy ra được học sinh. */
export async function anonIdOf(attemptId: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`gsec-attempt:${attemptId}`));
  return [...new Uint8Array(hash).slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function log(db: Db, anonId: string, r: CallRecord, output: unknown): Promise<void> {
  await db.insert(schema.aiLog).values({
    id: crypto.randomUUID(),
    role: r.service,
    anonId,
    promptVersion: r.promptVersion ?? '',
    status: r.status,
    model: r.model,
    output,
    latencyMs: r.latencyMs,
    costMicros: r.costMicros,
    createdAt: Date.now(),
  });
}

export interface ServiceCtx {
  db: Db;
  limiter: DurableObjectNamespace;
  userId: string;
}

/** Chuyển một bản ghi thành chữ. Âm thanh chỉ đi qua, không lưu (Q2 của GĐ3); nhật ký chỉ ghi độ dài chữ. */
export async function transcribe(ctx: ServiceCtx, input: AudioInput): Promise<{ text: string; simulated: boolean }> {
  const { sources, limits } = await serviceConfig(ctx.db);
  const giveBack = await takeQuota(ctx.limiter, audioQuota(limits, ctx.userId, input.durationMs), 'audio');
  const r = await runService({ service: 'stt', schema: TranscriptSchema }, async (signal) => adapterFor('stt', sources).transcribe(input, signal));
  await log(ctx.db, input.anonId, r.record, r.ok ? { chars: r.value.text.length, audioMs: input.durationMs } : { audioMs: input.durationMs });
  if (!r.ok) {
    await giveBack();
    throw r.error;
  }
  return { text: r.value.text.trim(), simulated: sources.stt === 'simulated' };
}

export { ServiceError };
