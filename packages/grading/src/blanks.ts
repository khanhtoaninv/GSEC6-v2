// Chấm Trả lời ngắn · điền chỗ trống (Spec 8.3): một câu đúng khi mọi chỗ trống của câu đều đúng.
import type { ItemResult, RepairStep } from '@gsec/content';
import { accepted } from './compare';
import { GradingError } from './errors';
import { tryLabel } from './labels';
import { initLadder, ladderStep, requireCurrent, requireDone, requireFresh, submitFirst, submitRepair, type LadderState, type StepTexts } from './ladder';

export interface BlanksBody {
  items: { blanks: number; accept: string[][]; h?: string[] | undefined }[];
  h?: string[] | undefined;
  fullLines: string[];
}
export type BlanksState = LadderState<string[]>;

/** Câu nhiều chỗ trống hiện thành một dòng: "Do … wear". */
export const joinBlanks = (a: readonly string[]) => a.map((x) => x.trim()).join(' … ');

function checked(b: BlanksBody, i: number, answer: string[]): boolean {
  const it = b.items[i];
  if (!it || answer.length !== it.blanks || answer.some((x) => x.trim() === '')) throw new GradingError('Thiếu chỗ trống.');
  return answer.every((x, k) => accepted(x, it.accept[k] ?? []));
}

export const initBlanks = (b: BlanksBody): BlanksState => initLadder<string[]>(b.items.length);

export function firstBlanks(b: BlanksBody, s: BlanksState, answers: string[][]): { state: BlanksState; results: ItemResult[] } {
  requireFresh(s);
  if (answers.length !== b.items.length) throw new GradingError('Thiếu câu trả lời.');
  const ok = answers.map((a, i) => checked(b, i, a));
  return { state: submitFirst(answers, ok), results: answers.map((a, i) => ({ n: i + 1, answer: joinBlanks(a), ok: ok[i] as boolean })) };
}

export function stepBlanks(b: BlanksBody, s: BlanksState, t: StepTexts): RepairStep | null {
  const step = ladderStep(s, (i) => b.items[i]?.h, b.h, t);
  return step && { ...step, locked: [] };
}

export function repairBlanks(b: BlanksBody, s: BlanksState, item: number, answer: string[]): { state: BlanksState; ok: boolean } {
  requireCurrent(s, item);
  const ok = checked(b, item, answer);
  return { state: submitRepair<string[], BlanksState>(s, item, answer, ok), ok };
}

export function finishBlanks(b: BlanksBody, s: BlanksState) {
  requireDone(s);
  const items = b.items.map((_, i) => {
    const tries = s.tries[i] as number;
    return { n: i + 1, answer: joinBlanks(s.last[i] ?? []), tries, label: tryLabel(tries), fullLine: b.fullLines[i] };
  });
  return { kind: 'scored' as const, items, firstCount: items.filter((x) => x.tries === 1).length, total: items.length };
}
