// Logic thuần của Sắp xếp · theo nhãn ở phía App (không có đáp án). Vị trí tính phẳng qua mọi dãy (placesOf).
import { placesOf, type RepairStep } from '@gsec/content';
import type { OptionCell, StripCell } from '@gsec/ui';

export interface PublicGroup {
  name?: string | undefined;
  labels: string[];
  fixedFirst?: boolean | undefined;
  fixedLabel?: string | undefined;
}

/** Chỉ số phẳng của các vị trí phải điền trong một dãy. */
export function rangeOf(groups: PublicGroup[], group: number): number[] {
  return placesOf(groups).flatMap((p, i) => (p.group === group ? [i] : []));
}

/** Đặt nhãn vào vị trí `at`; nhãn đang ở vị trí khác cùng dãy thì chuyển sang (vị trí cũ thành trống). */
export function putLabel(answers: (string | null)[], range: number[], at: number, label: string): (string | null)[] {
  return answers.map((a, i) => (i === at ? label : range.includes(i) && a === label ? null : a));
}

/** Vị trí kế tiếp còn trống trong dãy; hết thì giữ nguyên. */
export function nextPlace(answers: (string | null)[], range: number[], from: number): number {
  const after = [...range.filter((i) => i > from), ...range.filter((i) => i < from)];
  return after.find((i) => answers[i] === null) ?? from;
}

/** Thêm ô câu cố định (xám) vào đầu dải của dãy. */
export function withFixed(group: PublicGroup, cells: StripCell[]): StripCell[] {
  return group.fixedFirst ? [{ n: 1, text: group.fixedLabel ?? null, mark: 'given', locked: true }, ...cells] : cells;
}

/** Hàng nhãn ở card làm bài: vị trí và cỡ không đổi; nhãn đã dùng nền xám, vẫn bấm được để chuyển chỗ. */
export function labelOptions(group: PublicGroup, answers: (string | null)[], range: number[], at: number): OptionCell[] {
  return group.labels.map((l) => ({
    value: l,
    label: l,
    selected: answers[at] === l,
    used: range.some((i) => i !== at && answers[i] === l),
    locked: Boolean(group.fixedFirst) && l === group.fixedLabel,
  }));
}

export function repairLabels(group: PublicGroup, step: RepairStep): OptionCell[] {
  return group.labels.map((l) => ({ value: l, label: l, locked: step.locked.includes(l) }));
}
