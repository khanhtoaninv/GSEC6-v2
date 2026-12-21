import { parseTaskCode } from './code';

/**
 * Nhận 3 số cuối (số cuối của Unit + Lesson + Task, Spec 3.1).
 * Tìm trong các mã bài có thật của khối hiện tại của học sinh:
 * - đúng một mã khớp: mở mã đó;
 * - nhiều mã khớp (Unit 1, 11, 21… cùng số cuối): App hiện lựa chọn ghi rõ Unit;
 * - không khớp: App giữ danh sách chip, không báo lỗi.
 */
export type ShortCodeResult =
  | { kind: 'one'; code: string }
  | { kind: 'many'; codes: string[] }
  | { kind: 'none' };

export function isShortCode(input: string): boolean {
  return /^\d{3}$/.test(input.trim());
}

export function resolveShortCode(
  input: string,
  grade: number,
  availableCodes: readonly string[],
): ShortCodeResult {
  const digits = input.trim();
  if (!isShortCode(digits)) return { kind: 'none' };
  const matches = availableCodes
    .filter((c) => {
      const t = parseTaskCode(c);
      return t !== null && t.grade === grade && c.endsWith(digits);
    })
    .sort();
  const unique = [...new Set(matches)];
  if (unique.length === 0) return { kind: 'none' };
  if (unique.length === 1) return { kind: 'one', code: unique[0] as string };
  return { kind: 'many', codes: unique };
}
