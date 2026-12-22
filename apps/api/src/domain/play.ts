// Các bước làm bài, tách khỏi nơi lưu: lượt làm của học sinh ghi vào D1, xem trước của Admin trả trạng thái về console
// (luật 5: xem trước chấm qua API). Mỗi bước nhận trạng thái cũ, trả trạng thái mới, phản hồi và kết quả khi xong bài.
import { AttemptApi, type Finish } from '@gsec/content';
import type { TaskDoc } from '@gsec/content/private';
import { GradingError, type FinishCore, type Grader, type Reading, type RubricAsk, type UnitRecord, type Verdict } from '@gsec/grading';
import type { z } from 'zod';

export interface Play {
  doc: TaskDoc;
  texts: Record<string, string>;
  params: Record<string, unknown>;
  state: unknown;
}
export interface Ended {
  core: FinishCore;
  units: UnitRecord[];
}
export interface Outcome {
  state: unknown;
  /** Phản hồi chưa có card kết thúc. */
  reply: Record<string, unknown>;
  /** Có khi bài vừa xong. */
  end: Ended | null;
}
type G<F extends Grader['flow']> = Extract<Grader, { flow: F }>;
type Judge = (ask: RubricAsk) => Promise<Verdict>;
type Body<S extends z.ZodType> = z.output<S>;

/** Khuôn luồng dùng được mỗi bước. */
export const FLOWS = {
  first: ['batch', 'form'],
  repair: ['batch', 'form'],
  unit: ['sequence', 'rubric'],
  keep: ['sequence', 'scale', 'rubric', 'form'],
  read: ['scale'],
  save: ['save'],
} as const satisfies Record<string, readonly Grader['flow'][]>;

export async function playFirst(p: Play, g: G<'batch' | 'form'>, req: Body<typeof AttemptApi.FirstRequest>, judge: Judge): Promise<Outcome> {
  const { body } = p.doc;
  // Biểu mẫu: `unchecked` là AI không dùng được nên học sinh xin nộp luôn; bài khác không có AI.
  const verdict = g.flow === 'form' && !req.unchecked ? await judge(g.plan(body, p.state, req.answers)) : null;
  const { state, results } = g.flow === 'form' ? g.first(body, p.state, req.answers, verdict) : g.first(body, p.state, req.answers);
  const step = g.step(body, state, p);
  return { state, reply: { results, step }, end: step ? null : g.finish(body, state) };
}

export async function playRepair(p: Play, g: G<'batch' | 'form'>, req: Body<typeof AttemptApi.RepairRequest>, judge: Judge): Promise<Outcome> {
  const { body } = p.doc;
  const args = [body, p.state, req.item, req.answer] as const;
  const { state, ok } = g.flow === 'form' ? g.repair(...args, await judge(g.planRepair(...args))) : g.repair(...args);
  const step = g.step(body, state, p);
  return { state, reply: { ok, item: req.item, step }, end: step ? null : g.finish(body, state) };
}

export async function playUnit(p: Play, g: G<'sequence' | 'rubric'>, req: Body<typeof AttemptApi.UnitRequest>, judge: Judge): Promise<Outcome> {
  if (req.answer.length > (g.flow === 'rubric' ? g.maxChars : AttemptApi.TEXT_MAX.line)) throw new GradingError('Câu trả lời quá dài.');
  const { body } = p.doc;
  const args = [body, p.state, req.item, req.answer] as const;
  const r = g.flow === 'rubric' ? g.apply(...args, req.mode, await judge(g.plan(...args))) : g.unit(...args, req.mode, p);
  const { state, done, ...rest } = r;
  return { state, reply: { ...rest, item: req.item, step: r.ok ? null : g.step(body, state, p) }, end: done ? g.finish(body, state) : null };
}

/** Bỏ qua hoặc giữ một đơn vị; dạng không có lối ra thì null. */
export function playKeep(p: Play, g: G<'sequence' | 'scale' | 'rubric' | 'form'>, req: Body<typeof AttemptApi.KeepRequest>): Outcome | null {
  const { body } = p.doc;
  const { item, unchecked } = req;
  if (g.flow === 'form') {
    const state = g.keep(p.state, item);
    const step = g.step(body, state, p);
    return { state, reply: { item, label: 'kept', step }, end: step ? null : g.finish(body, state) };
  }
  if (!g.moveOn) return null;
  if (g.flow === 'rubric' && (req.answer?.length ?? 0) > g.maxChars) throw new GradingError('Câu trả lời quá dài.');
  const skip = unchecked ? { answer: req.answer ?? '', mode: req.mode ?? 'type' } : null;
  const { state, done, ...rest } = g.flow === 'rubric' ? g.moveOn(body, p.state, item, skip) : g.moveOn(body, p.state, item, unchecked);
  return { state, reply: { ...rest, item }, end: done ? g.finish(body, state) : null };
}

export function playRead(p: Play, g: G<'scale'>, item: number, reading: Reading): Outcome {
  const { body } = p.doc;
  const { state, ok, done, label, score } = g.apply(body, p.state, item, reading, p);
  return {
    state,
    reply: { ok, item, score, label, step: ok ? null : g.step(body, state, p), simulated: reading.simulated },
    end: done ? g.finish(body, state) : null,
  };
}

interface Audio {
  segments: { label: string; start: number; end: number; script?: string }[];
}

/** Các dòng học sinh vừa làm, để lưu cho mã sau; bài không có `saveFor` thì rỗng. */
export const savedLines = (doc: TaskDoc, core: FinishCore) =>
  doc.link?.saveFor === undefined ? [] : core.items.flatMap((it) => (it.answer === null ? [] : [{ ...(it.prompt === undefined ? {} : { label: it.prompt }), text: it.answer }]));

/** Card kết thúc (lúc này mới có đáp án và script). `after`: phần chỉ lượt làm thật mới có (mã kế tiếp, xong Lesson). */
export function finishCard(doc: TaskDoc, core: FinishCore, after: Pick<Finish, 'next' | 'unitDone' | 'lessonDone'>): Finish {
  const audio = (doc.body as { audio?: Audio }).audio;
  // Audio mẫu của bài Nói theo mẫu không có script riêng: chữ luyện đọc đã nằm ở từng đơn vị.
  const script = audio?.segments.some((s) => s.script) && audio.segments.map((s) => ({ label: s.label, start: s.start, end: s.end, text: s.script ?? '' }));
  const count = savedLines(doc, core).length;
  return AttemptApi.Finish.parse({ ...core, ...(count ? { saved: { count, code: doc.link?.saveFor ?? null } } : {}), ...(script ? { script } : {}), ...after });
}
