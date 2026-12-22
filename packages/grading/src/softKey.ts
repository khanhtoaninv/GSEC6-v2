// Chấm Khóa mềm (Spec 7.1, 8.5; Kế hoạch v2 12.3 bước 3.5): 60145 trả lời theo thẻ, 60146 đặt câu hỏi.
// Đạt khi là câu đầy đủ (đủ số từ) và có từ khóa; không cần AI. Move on hiện cùng gợi ý 3/3.
import type { InputMode, UnitStep } from '@gsec/content';
import { accepted } from './compare';
import { GradingError } from './errors';
import { hintFor } from './hints';
import { tryLabel } from './labels';
import type { StepTexts } from './ladder';
import { hasAny, wordsOf } from './phrases';

/** Một đơn vị của hai dạng, đưa về cùng một hình. */
export interface SoftUnit {
  keywords: string[];
  /** Câu mẫu, chỉ lộ khi Move on hoặc ở card kết thúc. */
  model: string;
  h?: string[] | undefined;
  /** Câu chấp nhận nguyên văn. */
  accept?: string[] | undefined;
  /** Phải có từ để hỏi (60146). */
  question: boolean;
  /** Câu Coach hỏi (60145). */
  prompt?: string | undefined;
  /** Câu Coach trả lời sau khi học sinh hỏi (60146). */
  reply?: string | undefined;
}
export interface SoftBody {
  units: SoftUnit[];
  h?: string[] | undefined;
}
export interface SoftState {
  at: number;
  log: { text: string; mode: InputMode }[][];
  /** Đơn vị đã Move on. */
  moved: number[];
}

/** Số lần chưa đạt thì có lối ra (Q5 của GĐ3: cùng gợi ý 3/3). */
export const EXIT_AFTER = 3;
const QUESTION_WORDS = ['what', 'which', 'who', 'whose', 'where', 'when', 'why', 'how'];

interface DialogBody {
  questions: { q: string; keywords: string[]; model: string; h?: string[] }[];
  h?: string[];
}
interface AskBody {
  fields: { questionKeywords: string[]; model: string; answer: string; accept?: string[]; h?: string[] }[];
  h?: string[];
}
export const fromDialog = (b: DialogBody): SoftBody => ({
  units: b.questions.map((q) => ({ keywords: q.keywords, model: q.model, h: q.h, question: false, prompt: q.q })),
  h: b.h,
});
export const fromAsk = (b: AskBody): SoftBody => ({
  units: b.fields.map((f) => ({ keywords: f.questionKeywords, model: f.model, accept: f.accept, h: f.h, question: true, reply: f.answer })),
  h: b.h,
});

export const initSoft = (b: SoftBody): SoftState => ({ at: 0, log: b.units.map(() => []), moved: [] });

function current(b: SoftBody, s: SoftState, item: number): SoftUnit {
  const u = b.units[item];
  if (item !== s.at || !u) throw new GradingError('Không phải câu đang làm.');
  return u;
}

export function submitSoft(b: SoftBody, s: SoftState, item: number, answer: string, mode: InputMode, minWords: number): { state: SoftState; ok: boolean; short: boolean } {
  const u = current(b, s, item);
  const words = wordsOf(answer);
  if (words.length === 0) throw new GradingError('Câu trả lời trống.');
  const exact = accepted(answer, [u.model, ...(u.accept ?? [])]);
  const short = !exact && words.length < minWords;
  const asks = !u.question || words.some((w) => QUESTION_WORDS.includes(w));
  const ok = exact || (!short && asks && hasAny(answer, u.keywords));
  const log = s.log.map((l, i) => (i === item ? [...l, { text: answer.trim(), mode }] : l));
  return { state: { ...s, at: ok ? item + 1 : item, log }, ok, short };
}

export function moveOnSoft(b: SoftBody, s: SoftState, item: number): SoftState {
  current(b, s, item);
  if ((s.log[item]?.length ?? 0) < EXIT_AFTER) throw new GradingError('Chưa được bỏ qua.');
  return { ...s, at: item + 1, moved: [...s.moved, item] };
}

export const softDone = (s: SoftState) => s.at === s.log.length;
export const softLabel = (s: SoftState, i: number) => (s.moved.includes(i) ? ('practise' as const) : tryLabel(s.log[i]?.length ?? 1));

export function stepSoft(b: SoftBody, s: SoftState, t: StepTexts): UnitStep | null {
  const tries = s.log[s.at]?.length ?? 0;
  if (tries === 0) return null;
  return { item: s.at, n: s.at + 1, tryNo: tries + 1, exit: tries >= EXIT_AFTER, ...hintFor(tries + 1, b.units[s.at]?.h, b.h, t.fallback, t.viFromTry) };
}

export function finishSoft(b: SoftBody, s: SoftState) {
  if (!softDone(s)) throw new GradingError('Bài chưa xong.');
  const items = b.units.map((u, i) => ({
    n: i + 1,
    answer: s.log[i]?.at(-1)?.text ?? null,
    tries: s.log[i]?.length ?? 0,
    label: softLabel(s, i),
    ...(s.moved.includes(i) ? { example: u.model } : {}),
    ...(u.prompt ? { prompt: u.prompt } : {}),
    ...(u.reply ? { reply: u.reply } : {}),
  }));
  return { kind: 'scored' as const, items, firstCount: items.filter((x) => x.label === 'first').length, total: items.length };
}
