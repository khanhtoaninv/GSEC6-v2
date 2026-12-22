// Chấm Sắp xếp · theo nhãn (Spec 8.2): mỗi vị trí là một câu của bậc thang, tính phẳng qua mọi dãy.
import { placesOf, type ItemResult, type RepairStep } from '@gsec/content';
import { GradingError } from './errors';
import { same, tryLabel } from './labels';
import { initLadder, ladderStep, requireCurrent, requireDone, requireFresh, submitFirst, submitRepair, type LadderState, type StepTexts } from './ladder';

export interface OrderGroup {
  name?: string | undefined;
  labels: string[];
  fixedFirst?: boolean | undefined;
  key: string[];
  sentences: Record<string, string>;
  h?: string[] | undefined;
  placeHints?: string[][] | undefined;
}
export interface OrderBody {
  groups: OrderGroup[];
}
export interface OrderState extends LadderState<string> {
  /** Nhãn đã thử sai ở từng vị trí. */
  locked: string[][];
}

/** Vị trí phải điền, kèm dãy và nhãn đúng. */
function cells(b: OrderBody) {
  return placesOf(b.groups).map((p) => {
    const group = b.groups[p.group] as OrderGroup;
    return { ...p, g: group, key: group.key[p.place - 1] as string };
  });
}

export function initOrder(b: OrderBody): OrderState {
  const n = cells(b).length;
  return { ...initLadder<string>(n), locked: Array.from({ length: n }, () => []) };
}

/** Lượt đầu: đủ mọi vị trí, mỗi dãy dùng mỗi nhãn đúng một lần (không tính câu cố định). */
export function firstOrder(b: OrderBody, s: OrderState, answers: string[]): { state: OrderState; results: ItemResult[] } {
  requireFresh(s);
  const cs = cells(b);
  if (answers.length !== cs.length) throw new GradingError('Thiếu vị trí.');
  b.groups.forEach((g, gi) => {
    const free = g.fixedFirst ? g.labels.filter((l) => l !== g.key[0]) : g.labels;
    const given = answers.filter((_, i) => cs[i]?.group === gi);
    if (new Set(given).size !== given.length || given.some((a) => !free.includes(a))) throw new GradingError('Nhãn không hợp lệ.');
  });
  const ok = cs.map((c, i) => same(answers[i], c.key));
  return {
    state: { ...submitFirst(answers, ok), locked: ok.map((v, i) => (v ? [] : [answers[i] as string])) },
    results: cs.map((c, i) => ({ n: c.place, answer: answers[i] as string, ok: ok[i] as boolean })),
  };
}

/** Nhãn không chọn được ở vị trí `i`: đã thử sai ở đó, hoặc đã đúng chỗ ở vị trí khác của cùng dãy. */
export function lockedPlace(b: OrderBody, s: OrderState, i: number): string[] {
  const cs = cells(b);
  const here = cs[i];
  if (!here) return [];
  const locked = new Set(s.locked[i]);
  if (here.g.fixedFirst) locked.add(here.g.key[0] as string);
  cs.forEach((c, j) => {
    if (c.group === here.group && s.ok[j]) locked.add(c.key);
  });
  return here.g.labels.filter((l) => locked.has(l));
}

export function stepOrder(b: OrderBody, s: OrderState, t: StepTexts): RepairStep | null {
  const cs = cells(b);
  const at = cs[s.queue[0] ?? -1];
  const step = ladderStep(s, () => at?.g.placeHints?.[at.place - 1], at?.g.h, t);
  return step && at ? { ...step, n: at.place, locked: lockedPlace(b, s, step.item) } : null;
}

export function repairOrder(b: OrderBody, s: OrderState, item: number, answer: string): { state: OrderState; ok: boolean } {
  requireCurrent(s, item);
  const c = cells(b)[item];
  if (!c?.g.labels.includes(answer)) throw new GradingError('Nhãn không hợp lệ.');
  if (lockedPlace(b, s, item).includes(answer)) throw new GradingError('Nhãn đã khóa.');
  const ok = same(answer, c.key);
  const next = submitRepair<string, OrderState>(s, item, answer, ok);
  return { state: ok ? next : { ...next, locked: s.locked.map((v, i) => (i === item ? [...v, answer] : v)) }, ok };
}

/** Card kết thúc: đếm "x of y" theo vị trí; nhãn lượt theo dãy = 1 + tổng số lần sửa trong dãy (Q3 của GĐ2). */
export function finishOrder(b: OrderBody, s: OrderState) {
  requireDone(s);
  const cs = cells(b);
  const groups = b.groups.map((g, gi) => {
    const tries = 1 + cs.reduce((n, c, i) => (c.group === gi ? n + (s.tries[i] as number) - 1 : n), 0);
    return {
      ...(g.name ? { name: g.name } : {}),
      order: g.key,
      lines: g.key.map((k) => g.sentences[k] ?? ''),
      tries,
      label: tryLabel(tries),
    };
  });
  return { kind: 'scored' as const, items: [], groups, firstCount: s.tries.filter((n) => n === 1).length, total: cs.length };
}
