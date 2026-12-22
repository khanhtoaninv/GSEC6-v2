// Logic thuần của dạng Chọn ở phía App (không có đáp án): lựa chọn, số cột, ô của các dải.
import type { ItemResult, RepairStep } from '@gsec/content';
import type { Mark, MatrixRow, OptionCell, StripCell } from '@gsec/ui';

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

/** Ô lựa chọn ở card làm bài: ngân hàng khóa chữ đã dùng đủ `reuse` lần (trừ chữ của chính ô đang chọn). */
export function workOptions(v: ChooseView, answers: (string | null)[], current: number): OptionCell[] {
  return v.choices.map((c) => {
    const used = usedCount(answers, c, current);
    const left = v.reuse - used;
    return {
      value: c,
      label: c,
      selected: answers[current] === c,
      locked: Number.isFinite(v.reuse) && left <= 0,
      sub: Number.isFinite(v.reuse) && v.reuse > 1 ? `×${Math.max(0, left)}` : v.labelSub?.[v.choices.indexOf(c)],
    };
  });
}

export function missingOf(answers: (string | null)[]): number[] {
  return answers.flatMap((a, i) => (a === null ? [i] : []));
}

/** Ô kế tiếp còn trống sau `from` (vòng lại từ đầu); hết ô trống thì giữ nguyên. */
export function nextEmpty(answers: (string | null)[], from: number): number {
  for (let k = 1; k <= answers.length; k++) {
    const i = (from + k) % answers.length;
    if (answers[i] === null) return i;
  }
  return from;
}

export function workCells(answers: (string | null)[], current: number, missing: number[]): StripCell[] {
  return answers.map((a, i) => ({
    n: i + 1,
    text: a,
    mark: (i === current ? 'current' : missing.includes(i) ? 'missing' : a ? 'filled' : 'pending') as Mark,
  }));
}

export function firstTryCells(results: ItemResult[]): StripCell[] {
  return results.map((r) => ({ n: r.n, text: r.answer, mark: r.ok ? 'ok' : 'err' }));
}

/** Câu đã xong ở bước sửa: đúng lần đầu, hoặc đã sửa đúng (`fixed`). */
export function doneValue(results: ItemResult[], fixed: Record<number, string>, i: number): string | null {
  if (fixed[i] !== undefined) return fixed[i] as string;
  const r = results[i];
  return r?.ok ? r.answer : null;
}

/** Dải đầu card Try again (hộp): câu đang sửa hồng; câu xong xám kèm chữ và ✓; câu chưa sửa trắng. */
export function repairCells(results: ItemResult[], fixed: Record<number, string>, step: RepairStep): StripCell[] {
  return results.map((r, i) => {
    if (i === step.item) return { n: r.n, text: null, mark: 'current' };
    const d = doneValue(results, fixed, i);
    return d !== null ? { n: r.n, text: d, mark: 'done' } : { n: r.n, text: null, mark: 'pending' };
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
