// Nhãn lượt và câu trả lời (Spec 7.1; Bộ tiêu chuẩn "nhãn mức độ = số lượt làm").
import type { TryLabel } from '@gsec/content';

/** Số lượt = 1 + số lần sửa. 1 → 1st try; 2 → 2nd; 3 → 3rd; từ 4 → 4th try+. */
export function tryLabel(tries: number): TryLabel {
  if (tries <= 1) return 'first';
  if (tries === 2) return 'second';
  if (tries === 3) return 'third';
  return 'fourthPlus';
}

/** So sánh câu trả lời chọn: bỏ khoảng trắng hai đầu, không phân biệt hoa thường. */
export function same(a: string | null | undefined, b: string | null | undefined): boolean {
  return typeof a === 'string' && typeof b === 'string' && a.trim().toLowerCase() === b.trim().toLowerCase();
}
