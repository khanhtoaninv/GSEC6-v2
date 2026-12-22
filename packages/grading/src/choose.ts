// Chấm dạng Chọn (ma trận, ngân hàng) ở máy chủ: lượt đầu, bậc thang sửa, kết thúc (Spec 7, 8.1).
import type { ItemResult, RepairStep } from '@gsec/content';
import { GradingError } from './errors';
import { same, tryLabel } from './labels';
import { initLadder, ladderStep, requireCurrent, requireDone, requireFresh, submitFirst, submitRepair, type LadderState, type StepTexts } from './ladder';

/** Phần nội dung đầy đủ mà bộ chấm cần (ma trận hoặc ngân hàng). */
export interface ChooseBody {
  labels?: string[];
  bank?: string[];
  reuse?: number;
  items: { key: string; h?: string[] | undefined }[];
  h?: string[] | undefined;
  fullLines: string[];
}

/** Trạng thái lượt làm lưu ở máy chủ: bậc thang chung, cộng lựa chọn đã sai của từng câu. */
export interface ChooseState extends LadderState<string> {
  locked: string[][];
}

export function choicesOf(b: ChooseBody): string[] {
  return b.labels ?? b.bank ?? [];
}

export function initChoose(b: ChooseBody): ChooseState {
  return { ...initLadder<string>(b.items.length), locked: b.items.map(() => []) };
}

/** Lượt đầu: đủ câu, mỗi câu một lựa chọn hợp lệ; bài ngân hàng không dùng chữ quá `reuse` lần. */
export function firstTry(b: ChooseBody, s: ChooseState, answers: string[]): { state: ChooseState; results: ItemResult[] } {
  requireFresh(s);
  const choices = choicesOf(b);
  if (answers.length !== b.items.length) throw new GradingError('Thiếu câu trả lời.');
  if (answers.some((a) => !choices.some((c) => same(c, a)))) throw new GradingError('Lựa chọn không hợp lệ.');
  if (b.bank && b.reuse) {
    const count = new Map<string, number>();
    for (const a of answers) count.set(a.toLowerCase(), (count.get(a.toLowerCase()) ?? 0) + 1);
    if ([...count.values()].some((n) => n > (b.reuse as number))) throw new GradingError('Dùng chữ quá số lần.');
  }
  const ok = b.items.map((it, i) => same(answers[i], it.key));
  const state: ChooseState = {
    ...submitFirst(answers, ok),
    locked: b.items.map((_, i) => (ok[i] ? [] : [answers[i] as string])),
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
  const step = ladderStep(s, (i) => b.items[i]?.h, b.h, t);
  return step && { ...step, locked: lockedFor(b, s, step.item) };
}

/** Một lần sửa (chạm là nộp): chỉ nhận câu đang sửa và lựa chọn chưa khóa. */
export function repair(b: ChooseBody, s: ChooseState, item: number, answer: string): { state: ChooseState; ok: boolean } {
  requireCurrent(s, item);
  const choice = choicesOf(b).find((c) => same(c, answer));
  if (choice === undefined) throw new GradingError('Lựa chọn không hợp lệ.');
  if (lockedFor(b, s, item).includes(choice)) throw new GradingError('Lựa chọn đã khóa.');
  const ok = same(choice, b.items[item]?.key);
  const next = submitRepair<string, ChooseState>(s, item, choice, ok);
  return { state: ok ? next : { ...next, locked: s.locked.map((v, i) => (i === item ? [...v, choice] : v)) }, ok };
}

/** Dữ liệu card kết thúc: nhãn từng câu, đáp án hoàn chỉnh (chỉ trả ở đây). */
export function finishChoose(b: ChooseBody, s: ChooseState) {
  requireDone(s);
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
