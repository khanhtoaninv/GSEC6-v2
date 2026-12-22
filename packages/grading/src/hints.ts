// Chọn gợi ý theo bậc (Spec 7.2): gợi ý riêng câu → gợi ý chung của bài → chữ mặc định của Task Form.
export type Hint = readonly string[] | undefined;

function complete(h: Hint): h is readonly string[] {
  return h !== undefined && h.length > 0 && h.some((x) => x.trim() !== '');
}

/**
 * Bậc gợi ý cho lần thử `tryNo` (2 = lần sửa đầu): lần 1 dùng bậc 1, từ lần 2 dùng bậc 2.
 * Tiếng Việt (bậc 3) chỉ có từ lần sửa thứ `viFromTry`.
 */
export function hintFor(
  tryNo: number,
  itemHint: Hint,
  generalHint: Hint,
  fallback: readonly [string, string, string],
  viFromTry: number,
): { hint: string; vi: string | null } {
  const h = complete(itemHint) ? itemHint : complete(generalHint) ? generalHint : fallback;
  const repairNo = Math.max(1, tryNo - 1);
  const pick = (i: number) => h[i]?.trim() || fallback[i] || '';
  const hint = repairNo === 1 ? pick(0) : pick(1) || pick(0);
  const vi = repairNo >= viFromTry ? pick(2) || null : null;
  return { hint, vi };
}
