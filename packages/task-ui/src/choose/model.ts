// Logic thuần của dạng Chọn ở phía App (không có đáp án): lựa chọn, số cột, ô của các dải.
import type { ItemResult, RepairStep } from '@gsec/content';
import type { MatrixRow, OptionCell } from '@gsec/ui';
import { doneValue } from '../batch/cells';

export { doneValue, firstTryCells, missingOf, nextEmpty, repairCells, workCells } from '../batch/cells';

export interface ChooseView {
  kind: 'matrix' | 'bank';
  choices: string[];
  /** Số lần mỗi chữ được dùng; ma trận không giới hạn. */
  reuse: number;
  n: number;
  display: 'table' | 'box';
  labelSub?: string[] | undefined;
}

type ChooseTask =
  | { form: 'choose.matrix'; body: { labels: string[]; labelSub?: string[] | undefined; display?: 'table' | 'box' | undefined; items: object[] } }
  | { form: 'choose.bank'; body: { bank: string[]; reuse: number; display?: 'table' | 'box' | undefined; items: object[] } };

/** Cách hiện: dữ liệu bài (`display`) thắng tham số Task Form; mặc định ma trận = bảng, ngân hàng = hộp. */
export function viewOf(task: ChooseTask, params: Record<string, unknown>): ChooseView {
  const p = params.display === 'table' || params.display === 'box' ? params.display : undefined;
  if (task.form === 'choose.matrix') {
    return {
      kind: 'matrix',
      choices: task.body.labels,
      reuse: Infinity,
      n: task.body.items.length,
      display: task.body.display ?? p ?? 'table',
      labelSub: task.body.labelSub,
    };
  }
  return { kind: 'bank', choices: task.body.bank, reuse: task.body.reuse, n: task.body.items.length, display: task.body.display ?? p ?? 'box' };
}

/** Số cột (Bộ tiêu chuẩn D1): chữ ngắn 4 cột khi số câu chia hết cho 4, chữ dài 2 cột, còn lại 3. */
export function stripColumns(v: ChooseView): number {
  const long = v.choices.some((c) => c.length > 6);
  if (long) return 2;
  return v.n % 4 === 0 ? 4 : 3;
}

export function optionColumns(v: ChooseView): number {
  if (v.kind === 'matrix') return Math.min(4, v.choices.length);
  return stripColumns(v);
}

export function usedCount(answers: (string | null)[], choice: string, except?: number): number {
  return answers.reduce((n, a, i) => (a === choice && i !== except ? n + 1 : n), 0);
}

/**
 * Đặt chữ vào ô `at`. Chữ ngân hàng đã dùng đủ `reuse` lần ở ô khác thì chuyển sang (ô cũ thành trống);
 * dùng được nhiều lần thì lấy từ ô có số lớn nhất.
 */
export function putChoice(v: ChooseView, answers: (string | null)[], at: number, choice: string): (string | null)[] {
  const next = answers.map((a, i) => (i === at ? choice : a));
  if (usedCount(answers, choice, at) < v.reuse) return next;
  const from = next.findLastIndex((a, i) => a === choice && i !== at);
  return next.map((a, i) => (i === from ? null : a));
}

/** Ô lựa chọn ở card làm bài: chữ ngân hàng đã dùng đủ `reuse` lần ở ô khác nền xám, vẫn bấm được để chuyển chỗ. */
export function workOptions(v: ChooseView, answers: (string | null)[], current: number): OptionCell[] {
  return v.choices.map((c) => {
    const used = usedCount(answers, c, current);
    const left = v.reuse - used;
    return {
      value: c,
      label: c,
      selected: answers[current] === c,
      used: left <= 0,
      sub: Number.isFinite(v.reuse) && v.reuse > 1 ? `×${Math.max(0, left)}` : v.labelSub?.[v.choices.indexOf(c)],
    };
  });
}

/** Hàng của bảng ở card Try again: hàng xong khóa, ✓ ở cột đã chọn đúng; hàng đang sửa chọn được; còn lại mờ. */
export function repairRows(results: ItemResult[], fixed: Record<number, string>, step: RepairStep): MatrixRow[] {
  return results.map((r, i) => {
    if (i === step.item) return { n: r.n, value: null, state: 'active', locked: step.locked };
    const d = doneValue(results, fixed, i);
    return d !== null ? { n: r.n, value: null, state: 'done', okValue: d } : { n: r.n, value: null, state: 'waiting' };
  });
}

export function repairOptions(v: ChooseView, step: RepairStep): OptionCell[] {
  return v.choices.map((c, i) => ({ value: c, label: c, locked: step.locked.includes(c), sub: v.labelSub?.[i] }));
}
