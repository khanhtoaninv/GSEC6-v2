// Chữ của kết quả ở trang Giáo viên. Bài mở chỉ có nhãn, không có con số (B7).
import type { ProgressCell, ResultSummary } from '@gsec/content';

type Label = NonNullable<Extract<ResultSummary, { kind: 'open' }>['label']>;

export const LABEL: Record<Label, string> = {
  first: 'Đạt lần 1',
  second: 'Đạt lần 2',
  third: 'Đạt lần 3',
  fourthPlus: 'Đạt từ lần 4',
  ready: 'Đạt ngay',
  improved: 'Đạt sau khi sửa',
  kept: 'Giữ bài chưa đạt',
  practise: 'Cần luyện thêm',
  notChecked: 'Chưa chấm',
};

export function resultText(r: ResultSummary | null): string {
  if (!r) return 'Đã làm';
  if (r.kind === 'saved') return 'Đã lưu';
  if (r.kind === 'open') return r.label ? LABEL[r.label] : 'Đã làm';
  if (r.kind === 'scale') return r.average === null ? LABEL.notChecked : `${r.average} điểm`;
  return `${r.first}/${r.total} đúng ngay`;
}

/** Ô bảng tiến độ, cũng dùng cho CSV. */
export function cellText(c: ProgressCell): string {
  if (c.status === 'none') return '';
  return c.status === 'started' ? 'Đang dở' : resultText(c.result);
}

export const dateText = (ms: number) => new Date(ms).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
