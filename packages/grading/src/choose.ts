// Chấm dạng Chọn (ma trận, ngân hàng) ở máy chủ: lượt đầu, bậc thang sửa, kết thúc (Spec 7, 8.1).
import type { ItemResult, RepairStep } from '@gsec/content';
import { hintFor, type Hint } from './hints';
import { same, tryLabel } from './labels';

/** Phần nội dung đầy đủ mà bộ chấm cần (ma trận hoặc ngân hàng). */
export interface ChooseBody {
  labels?: string[];
  bank?: string[];
  reuse?: number;
  items: { key: string; h?: string[] | undefined }[];
  h?: string[] | undefined;
  fullLines: string[];
}

/** Trạng thái lượt làm lưu ở máy chủ (cột `attempt.state`). */
export interface ChooseState {
  first: (string | null)[] | null;
  /** Câu trả lời mới nhất của từng câu. */
  last: (string | null)[];
  tries: number[];
  ok: boolean[];
  locked: string[][];
  /** Câu còn phải sửa, theo thứ tự từ trái sang phải. */
  queue: number[];
  /** Số câu sai ở lượt đầu (mẫu số của "1 of 5"). */
  repairTotal: number;
}

export interface StepTexts {
  /** Gợi ý mặc định của Task Form: choose.hint1–3. */
  fallback: readonly [string, string, string];
  viFromTry: number;
}

export class GradingError extends Error {
  override name = 'GradingError';
}

export function choicesOf(b: ChooseBody): string[] {
  return b.labels ?? b.bank ?? [];
}

export function initChoose(b: ChooseBody): ChooseState {
  const n = b.items.length;
  return {
    first: null,
    last: Array(n).fill(null),
    tries: Array(n).fill(0),
    ok: Array(n).fill(false),
    locked: Array.from({ length: n }, () => []),
    queue: [],
    repairTotal: 0,
  };
}

/** Lượt đầu: đủ câu, mỗi câu một lựa chọn hợp lệ; bài ngân hàng không dùng chữ quá `reuse` lần. */
export function firstTry(b: ChooseBody, s: ChooseState, answers: string[]): { state: ChooseState; results: ItemResult[] } {
  if (s.first !== null) throw new GradingError('Đã nộp lượt đầu.');
  const choices = choicesOf(b);
  if (answers.length !== b.items.length) throw new GradingError('Thiếu câu trả lời.');
  if (answers.some((a) => !choices.some((c) => same(c, a)))) throw new GradingError('Lựa chọn không hợp lệ.');
  if (b.bank && b.reuse) {
    const count = new Map<string, number>();
    for (const a of answers) count.set(a.toLowerCase(), (count.get(a.toLowerCase()) ?? 0) + 1);
    if ([...count.values()].some((n) => n > (b.reuse as number))) throw new GradingError('Dùng chữ quá số lần.');
  }
  const ok = b.items.map((it, i) => same(answers[i], it.key));
  const queue = ok.flatMap((v, i) => (v ? [] : [i]));
  const state: ChooseState = {
    first: [...answers],
    last: [...answers],
    tries: b.items.map(() => 1),
    ok,
    locked: b.items.map((_, i) => (ok[i] ? [] : [answers[i] as string])),
    queue,
    repairTotal: queue.length,
  };
  return { state, results: answers.map((a, i) => ({ n: i + 1, answer: a, ok: ok[i] as boolean })) };
}

/** Lựa chọn bị khóa ở câu `i`: các lựa chọn đã sai, cộng chữ ngân hàng đã đủ lượt dùng ở câu khác đã đúng. */
export function lockedFor(b: ChooseBody, s: ChooseState, i: number): string[] {
  const locked = new Set(s.locked[i]);
  if (b.bank && b.reuse) {
    for (const word of b.bank) {
      const used = s.ok.filter((v, j) => v && j !== i && same(b.items[j]?.key, word)).length;
      if (used >= b.reuse) locked.add(word);
    }
  }
  return choicesOf(b).filter((c) => locked.has(c));
}

/** Bước sửa hiện tại, hoặc null khi đã sửa xong mọi câu. */
export function currentStep(b: ChooseBody, s: ChooseState, t: StepTexts): RepairStep | null {
  const i = s.queue[0];
  if (i === undefined) return null;
  const tryNo = (s.tries[i] as number) + 1;
  const { hint, vi } = hintFor(tryNo, b.items[i]?.h as Hint, b.h, t.fallback, t.viFromTry);
  return {
    item: i,
    n: i + 1,
    tryNo,
    order: s.repairTotal - s.queue.length + 1,
    count: s.repairTotal,
    hint,
    vi,
    locked: lockedFor(b, s, i),
  };
}

/** Một lần sửa (chạm là nộp): chỉ nhận câu đang sửa và lựa chọn chưa khóa. */
export function repair(b: ChooseBody, s: ChooseState, item: number, answer: string): { state: ChooseState; ok: boolean } {
  if (s.queue[0] !== item) throw new GradingError('Không phải câu đang sửa.');
  const choice = choicesOf(b).find((c) => same(c, answer));
  if (choice === undefined) throw new GradingError('Lựa chọn không hợp lệ.');
  if (lockedFor(b, s, item).includes(choice)) throw new GradingError('Lựa chọn đã khóa.');
  const ok = same(choice, b.items[item]?.key);
  const next: ChooseState = {
    ...s,
    last: s.last.map((v, i) => (i === item ? choice : v)),
    tries: s.tries.map((v, i) => (i === item ? v + 1 : v)),
    ok: s.ok.map((v, i) => (i === item ? ok : v)),
    locked: s.locked.map((v, i) => (i === item && !ok ? [...v, choice] : v)),
    queue: ok ? s.queue.slice(1) : s.queue,
  };
  return { state: next, ok };
}

export function isDone(s: ChooseState): boolean {
  return s.first !== null && s.queue.length === 0;
}

/** Dữ liệu card kết thúc: nhãn từng câu, đáp án hoàn chỉnh (chỉ trả ở đây). */
export function finishChoose(b: ChooseBody, s: ChooseState) {
  if (!isDone(s)) throw new GradingError('Bài chưa xong.');
  const items = b.items.map((it, i) => ({
    n: i + 1,
    answer: s.last[i] ?? null,
    tries: s.tries[i] as number,
    label: tryLabel(s.tries[i] as number),
    key: it.key,
    fullLine: b.fullLines[i],
  }));
  const firstCount = items.filter((x) => x.tries === 1).length;
  return { kind: 'scored' as const, items, firstCount, total: items.length };
}
