// Duyệt cây JSON nội dung: ô "…", lời sửa AI nháp, trường lạ.
import { PLACEHOLDER } from '../common/public';

type Visit = (value: unknown, path: string) => void;

/** Duyệt mọi giá trị trong một cây JSON, kèm đường dẫn dạng `a.b.0.c`. */
export function walk(value: unknown, visit: Visit, path = ''): void {
  visit(value, path);
  if (Array.isArray(value)) {
    value.forEach((v, i) => walk(v, visit, join(path, String(i))));
  } else if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) walk(v, visit, join(path, k));
  }
}

function join(path: string, key: string): string {
  return path === '' ? key : `${path}.${key}`;
}

/** Các khóa có trong dữ liệu vào nhưng lược đồ đã bỏ (gõ sai tên trường, trường lạ). */
export function droppedKeys(input: unknown, parsed: unknown, path = ''): string[] {
  if (Array.isArray(input) && Array.isArray(parsed)) {
    return input.flatMap((v, i) => droppedKeys(v, parsed[i], join(path, String(i))));
  }
  if (isObject(input) && isObject(parsed)) {
    return Object.entries(input).flatMap(([k, v]) =>
      k in parsed ? droppedKeys(v, parsed[k], join(path, k)) : [join(path, k)],
    );
  }
  return [];
}

function isObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

/** Đường dẫn các ô chữ còn đúng "…" (ô bắt buộc chưa nhập, Spec 13.1c). */
export function placeholderPaths(value: unknown): string[] {
  const out: string[] = [];
  walk(value, (v, p) => {
    if (typeof v === 'string' && v.trim() === PLACEHOLDER) out.push(p);
  });
  return out;
}

const isCorrection = (v: unknown): v is { en: string; vi: string; status: string } => isObject(v) && 'status' in v && typeof v.en === 'string' && typeof v.vi === 'string';

/** Lời sửa còn dấu "…" ở bất kỳ chỗ nào: chữ mẫu của bản Giả lập chưa được viết lại (Q8 của GĐ4). */
export function unfinishedCorrections(value: unknown): string[] {
  const out: string[] = [];
  walk(value, (v, p) => {
    if (isCorrection(v) && `${v.en}${v.vi}`.includes(PLACEHOLDER)) out.push(p);
  });
  return out;
}

/** Đường dẫn các lời sửa còn ở trạng thái AI nháp (Spec 13.1b). */
export function aiDraftPaths(value: unknown): string[] {
  const out: string[] = [];
  walk(value, (v, p) => {
    if (isCorrection(v) && v.status === 'ai_draft') out.push(p);
  });
  return out;
}
