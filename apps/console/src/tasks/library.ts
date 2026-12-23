// Lọc, sắp xếp và nhãn trạng thái của Kho Task (Spec 13.1c). Bộ lọc đọc từ địa chỉ và ghi lại vào địa chỉ.
import { FORM_DEFS } from '@gsec/content';
import type { TaskRow } from '@gsec/content/private';
import type { Query } from '../app/nav';
import { readSort, sortBy, type Sort } from '../app/sort';
import type { Place } from './Names';

export interface Filter {
  grade: string;
  unit: string;
  text: string;
  archived: boolean;
  /** Chỉ bài cần xử lý: nháp, có bản nháp, có lỗi, cần rà lại. */
  todo: boolean;
}
export const NO_FILTER: Filter = { grade: '', unit: '', text: '', archived: false, todo: false };

export const readFilter = (q: Query): Filter => ({ grade: q.grade ?? '', unit: q.unit ?? '', text: q.q ?? '', archived: q.hidden === '1', todo: q.todo === '1' });
export const writeFilter = (f: Filter): Query => ({ grade: f.grade, unit: f.unit, q: f.text, hidden: f.archived ? '1' : '', todo: f.todo ? '1' : '' });

export const placeOf = (code: string): Place => ({ grade: Number(code[0]), unit: Number(code.slice(1, 3)), lesson: Number(code[3]) });
export const samePlace = (a: Place, b: Place) => a.grade === b.grade && a.unit === b.unit && a.lesson === b.lesson;

const names = new Map<string, string>(FORM_DEFS.map((d) => [d.id, d.name]));
export const formName = (id: string) => names.get(id) ?? id;

export const needsWork = (t: TaskRow) => !t.archived && (t.status !== 'published' || t.draft || t.needsReview || t.issues.length > 0);

/** Chỉ nêu trạng thái khác bình thường (Spec 5.2): bài đã xuất bản, không có gì phải làm thì không có nhãn. */
export function taskTags(t: TaskRow): { text: string; warn: boolean }[] {
  const tags: { text: string; warn: boolean }[] = [];
  if (t.archived) tags.push({ text: 'Đang ẩn', warn: false });
  else if (t.status !== 'published') tags.push({ text: 'Nháp', warn: true });
  else if (t.draft) tags.push({ text: 'Có bản nháp', warn: true });
  if (t.needsReview) tags.push({ text: 'Cần rà lại', warn: true });
  if (t.provisional) tags.push({ text: 'giả định', warn: false });
  return tags;
}

export function filterRows(rows: readonly TaskRow[], f: Filter): TaskRow[] {
  const q = f.text.trim().toLowerCase();
  return rows.filter((r) => {
    const p = placeOf(r.code);
    return (f.archived || !r.archived) && (!f.todo || needsWork(r)) && (!f.grade || p.grade === Number(f.grade)) && (!f.unit || p.unit === Number(f.unit)) && (!q || `${r.code} ${r.title}`.toLowerCase().includes(q));
  });
}

const SORTS = ['code', 'title', 'form'] as const;
export type SortKey = (typeof SORTS)[number];
export const taskSort = (q: Query): Sort<SortKey> => readSort<SortKey>(q.sort, SORTS, 'code');
export const sortTasks = (rows: readonly TaskRow[], sort: Sort<SortKey>) => sortBy(rows, sort, (t, by) => (by === 'code' ? t.code : by === 'title' ? t.title : formName(t.formId)));

/** Bài trước và bài sau theo danh sách đang lọc. Bài vừa sửa xong có thể không còn khớp bộ lọc: khi đó lấy theo Task ID. */
export function neighbours(order: readonly TaskRow[], current: TaskRow | undefined): { before: TaskRow | undefined; after: TaskRow | undefined } {
  if (!current) return { before: undefined, after: undefined };
  const at = order.findIndex((r) => r.id === current.id);
  if (at >= 0) return { before: order[at - 1], after: order[at + 1] };
  const byCode = [...order].sort((a, b) => a.code.localeCompare(b.code));
  return { before: byCode.findLast((r) => r.code < current.code), after: byCode.find((r) => r.code > current.code) };
}
