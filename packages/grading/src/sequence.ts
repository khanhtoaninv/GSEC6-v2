// Chấm khuôn Từng đơn vị kiểu Khóa (Spec 6.2, 8.2 mảnh từ, 8.3 viết câu): từng câu một, máy chủ giữ thứ tự.
import type { InputMode, UnitStep } from '@gsec/content';
import { accepted } from './compare';
import { GradingError } from './errors';
import { hintFor } from './hints';
import { tryLabel } from './labels';
import type { StepTexts } from './ladder';

/** Phần nội dung bộ chấm cần: mảnh từ có `key` (câu đúng chính), viết câu chỉ có `accept`. */
export interface SequenceBody {
  items: { key?: string | undefined; accept?: string[] | undefined; why?: string | undefined; h?: string[] | undefined }[];
  h?: string[] | undefined;
}
export interface SequenceState {
  /** Câu đang làm; bằng số câu khi đã xong. */
  at: number;
  /** Mọi lần trả lời của từng câu, giữ thô cho báo cáo. */
  log: { text: string; mode: InputMode }[][];
}

export const initSequence = (b: SequenceBody): SequenceState => ({ at: 0, log: b.items.map(() => []) });

const answersOf = (it: SequenceBody['items'][number]) => [...(it.key ? [it.key] : []), ...(it.accept ?? [])];

export function submitUnit(b: SequenceBody, s: SequenceState, item: number, answer: string, mode: InputMode): { state: SequenceState; ok: boolean } {
  const it = b.items[item];
  if (item !== s.at || !it) throw new GradingError('Không phải câu đang làm.');
  if (answer.trim() === '') throw new GradingError('Câu trả lời trống.');
  const ok = accepted(answer, answersOf(it));
  const log = s.log.map((l, i) => (i === item ? [...l, { text: answer.trim(), mode }] : l));
  return { state: { at: ok ? s.at + 1 : s.at, log }, ok };
}

export const sequenceLabel = (s: SequenceState, item: number) => tryLabel(s.log[item]?.length ?? 1);
export const sequenceDone = (s: SequenceState) => s.at === s.log.length;

/** Bước sửa của câu đang làm, khi câu đó đã có ít nhất một lần chưa đạt. */
export function stepUnit(b: SequenceBody, s: SequenceState, t: StepTexts): UnitStep | null {
  const tries = s.log[s.at]?.length ?? 0;
  if (tries === 0) return null;
  const tryNo = tries + 1;
  return { item: s.at, n: s.at + 1, tryNo, ...hintFor(tryNo, b.items[s.at]?.h, b.h, t.fallback, t.viFromTry) };
}

export function finishSequence(b: SequenceBody, s: SequenceState) {
  if (!sequenceDone(s)) throw new GradingError('Bài chưa xong.');
  const items = b.items.map((it, i) => ({
    n: i + 1,
    answer: s.log[i]?.at(-1)?.text ?? null,
    tries: s.log[i]?.length ?? 0,
    label: sequenceLabel(s, i),
    fullLine: answersOf(it)[0],
    ...(it.why ? { why: it.why } : {}),
  }));
  return { kind: 'scored' as const, items, firstCount: items.filter((x) => x.tries === 1).length, total: items.length };
}
