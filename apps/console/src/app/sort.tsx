// Sắp xếp bảng bằng cách bấm tiêu đề cột. Thứ tự viết gọn thành chữ để giữ trong địa chỉ: "title" là tăng, "-title" là giảm.
import { Icons } from '@gsec/ui';

export interface Sort<K extends string> {
  by: K;
  desc: boolean;
}

export function readSort<K extends string>(text: string | undefined, keys: readonly K[], usual: K): Sort<K> {
  const by = keys.find((k) => k === text?.replace(/^-/, ''));
  return by ? { by, desc: text?.startsWith('-') ?? false } : { by: usual, desc: false };
}

export const writeSort = (s: Sort<string>): string => (s.desc ? `-${s.by}` : s.by);

export function sortBy<T, K extends string>(rows: readonly T[], sort: Sort<K>, text: (row: T, by: K) => string): T[] {
  const side = sort.desc ? -1 : 1;
  return [...rows].sort((a, b) => side * text(a, sort.by).localeCompare(text(b, sort.by), 'vi', { numeric: true }));
}

export function SortTh<K extends string>({ label, by, sort, onSort }: { label: string; by: K; sort: Sort<K>; onSort: (s: Sort<K>) => void }) {
  const on = sort.by === by;
  const Arrow = sort.desc ? Icons.ArrowDown : Icons.ArrowUp;
  return (
    <th aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : 'none'}>
      <button type="button" className="sortbtn" onClick={() => onSort({ by, desc: on && !sort.desc })}>
        {label}
        {on && <Arrow size={12} aria-hidden="true" />}
      </button>
    </th>
  );
}
