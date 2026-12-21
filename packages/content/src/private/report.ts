import { PLACEHOLDER } from '../common/public';
import type { Hint } from '../common/private';

/**
 * Kết quả kiểm một Task (Spec 13.3):
 * - `error`: lỗi cấu trúc, không lưu được;
 * - `block`: lưu nháp được nhưng chặn xuất bản.
 */
export type IssueLevel = 'error' | 'block';
export interface Issue {
  level: IssueLevel;
  path: string;
  message: string;
}

export class Report {
  readonly issues: Issue[] = [];
  error(path: string, message: string): void {
    this.issues.push({ level: 'error', path, message });
  }
  block(path: string, message: string): void {
    this.issues.push({ level: 'block', path, message });
  }
}

export function isPlaceholder(s: string | undefined): boolean {
  return s === undefined || s.trim() === '' || s.trim() === PLACEHOLDER;
}

/** Gợi ý đủ 3 bậc, không bậc nào trống hay còn "…". */
export function hintComplete(h: Hint | undefined): boolean {
  return h !== undefined && h.length === 3 && h.every((x) => !isPlaceholder(x));
}

/** Mỗi câu có gợi ý 3 bậc, hoặc bài có gợi ý chung đủ 3 bậc (Spec 13.3). */
export function requireHints(
  items: readonly { h?: Hint | undefined }[],
  general: Hint | undefined,
  r: Report,
  path: string,
): void {
  if (hintComplete(general)) return;
  items.forEach((it, i) => {
    if (!hintComplete(it.h)) r.block(`${path}.${i}.h`, `Câu ${i + 1} chưa có gợi ý đủ 3 bậc.`);
  });
}

/** Số dòng câu đầy đủ phải bằng số câu. */
export function requireSameLength(
  lines: readonly unknown[],
  count: number,
  r: Report,
  path: string,
  what: string,
): void {
  if (lines.length !== count) {
    r.error(path, `${what}: có ${lines.length} dòng, bài có ${count} câu.`);
  }
}
