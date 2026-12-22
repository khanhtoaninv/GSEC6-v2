// Gọi dịch vụ ngoài theo cấu hình (Kế hoạch v2 12.3 bước 3.3): nguồn và hạn mức trong `settings`, trừ hạn mức
// trước khi gọi, trả lại khi dịch vụ lỗi, ghi `ai_log` không có dữ liệu cá nhân.
import {
  PronunciationSchema,
  ServiceError,
  TranscriptSchema,
  adapterFor,
  judgeSchema,
  maskNames,
  runService,
  suggestSchema,
  type AudioInput,
  type CallRecord,
  type PronunciationRequest,
  type Reply,
  type RunOptions,
  type ServiceSources,
  type SuggestRequest,
  type Suggestions,
} from '@gsec/adapters';
import type { Reading, RubricAsk, Verdict } from '@gsec/grading';
import { eq } from 'drizzle-orm';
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

/** Gọi một dịch vụ nghe: trừ thời lượng trong ngày, ghi nhật ký, lỗi thì trả lại thời lượng rồi ném lỗi. */
async function listen<T>(
  ctx: ServiceCtx,
  input: AudioInput,
  opts: Pick<RunOptions<T>, 'service' | 'schema'>,
  call: (sources: ServiceSources, signal: AbortSignal) => Promise<Reply<T>>,
  summary: (value: T) => Record<string, number>,
  /** Bản thu đã tính thời lượng ở một dịch vụ khác thì không tính lần nữa. */
  charged = false,
): Promise<{ value: T; simulated: boolean }> {
  const { sources, limits } = await serviceConfig(ctx.db);
  const giveBack = await takeQuota(ctx.limiter, charged ? [] : audioQuota(limits, ctx.userId, input.durationMs), 'audio');
  const r = await runService(opts, async (signal) => call(sources, signal));
  await log(ctx.db, input.anonId, r.record, { ...(r.ok ? summary(r.value) : {}), audioMs: input.durationMs });
  if (!r.ok) {
    await giveBack();
    throw r.error;
  }
  return { value: r.value, simulated: sources[opts.service] === 'simulated' };
}

/** Chuyển một bản ghi thành chữ. Việc lưu bản ghi (nếu có đồng ý) nằm ở `recordings`; nhật ký chỉ ghi độ dài chữ. */
export async function transcribe(ctx: ServiceCtx, input: AudioInput): Promise<{ text: string; simulated: boolean }> {
  const { value, simulated } = await listen(
    ctx,
    input,
    { service: 'stt', schema: TranscriptSchema },
    (sources, signal) => adapterFor('stt', sources).transcribe(input, signal),
    (v) => ({ chars: v.text.length }),
  );
  return { text: value.text.trim(), simulated };
}

/** Chấm phát âm một lần đọc theo mẫu. */
export async function assessReading(ctx: ServiceCtx, input: PronunciationRequest): Promise<Reading> {
  const { value, simulated } = await listen(
    ctx,
    input,
    { service: 'pronunciation', schema: PronunciationSchema },
    (sources, signal) => adapterFor('pronunciation', sources).assess(input, signal),
    (v) => ({ score: v.score }),
  );
  return { ...value, simulated };
}

/**
 * Chấm phát âm bài nói tự do, gửi từng đoạn không quá giới hạn của dịch vụ rồi lấy trung bình theo thời lượng
 * (F2 của GĐ3). Không chấm được thì trả null: bài nói vẫn được xét, riêng phát âm ghi "Not checked".
 */
export async function assessTalk(ctx: ServiceCtx, anonId: string, parts: { wav: Uint8Array; durationMs: number }[]): Promise<number | null> {
  try {
    const scores = await Promise.all(
      parts.map(async (part) => {
        const { value } = await listen(
          ctx,
          { ...part, anonId },
          { service: 'pronunciation', schema: PronunciationSchema },
          (sources, signal) => adapterFor('pronunciation', sources).assess({ ...part, anonId, reference: null, retry: 0 }, signal),
          (v) => ({ score: v.score }),
          true,
        );
        return value.score * part.durationMs;
      }),
    );
    return Math.round(scores.reduce((a, b) => a + b, 0) / parts.reduce((n, p) => n + p.durationMs, 0));
  } catch (e) {
    if (e instanceof ServiceError) return null;
    throw e;
  }
}

/** AI xét một bài mở. Tên học sinh bị che trước khi gửi; không có tiêu chí nào cần AI thì không gọi và không trừ hạn mức. */
export async function judge(ctx: ServiceCtx, target: { anonId: string; taskId: string }, ask: RubricAsk): Promise<Verdict> {
  if (ask.criteria.length === 0) return { praise: null, criteria: [], tips: [] };
  const { sources, limits } = await serviceConfig(ctx.db);
  const profile = await ctx.db.query.studentProfile.findFirst({ where: eq(schema.studentProfile.userId, ctx.userId) });
  const req = { ...ask, answer: maskNames(ask.answer, profile?.fullName), anonId: target.anonId };
  const giveBack = await takeQuota(ctx.limiter, aiQuota(limits, ctx.userId, target.taskId), 'ai');
  const r = await runService({ service: 'ai', schema: judgeSchema(req) }, async (signal) => adapterFor('ai', sources).judge(req, signal));
  await log(ctx.db, target.anonId, r.record, r.ok ? r.value : {});
  if (!r.ok) {
    await giveBack();
    throw r.error;
  }
  return r.value;
}

/** Sinh bản nháp lời sửa cho người soạn: tính vào hạn mức AI trong ngày của người đó, nhật ký không ghi nội dung bài. */
export async function suggestCorrections(ctx: ServiceCtx, req: SuggestRequest): Promise<Suggestions> {
  const { sources, limits } = await serviceConfig(ctx.db);
  const giveBack = await takeQuota(ctx.limiter, [{ key: `ai:${ctx.userId}`, limit: limits.aiPerDay, amount: 1 }], 'ai');
  const r = await runService({ service: 'ai', schema: suggestSchema(req) }, async (signal) => adapterFor('ai', sources).suggest(req, signal));
  await log(ctx.db, 'authoring', r.record, { suggested: r.ok ? r.value.length : 0 });
  if (!r.ok) {
    await giveBack();
    throw r.error;
  }
  return r.value;
}

export { ServiceError };
