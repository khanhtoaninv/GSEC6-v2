// Ô của các dải trong khuôn Cả bài (Spec 6.1), dùng chung cho Chọn, Sắp xếp và Điền chỗ trống. Không có đáp án.
import type { ItemResult, RepairStep } from '@gsec/content';
import type { Mark, StripCell } from '@gsec/ui';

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

/** Dải đầu card Try again: câu đang sửa hồng; câu xong xám kèm chữ và ✓; câu chưa sửa trắng. */
export function repairCells(results: ItemResult[], fixed: Record<number, string>, step: RepairStep): StripCell[] {
  return results.map((r, i) => {
    if (i === step.item) return { n: r.n, text: null, mark: 'current' };
    const d = doneValue(results, fixed, i);
    return d !== null ? { n: r.n, text: d, mark: 'done' } : { n: r.n, text: null, mark: 'pending' };
  });
}
