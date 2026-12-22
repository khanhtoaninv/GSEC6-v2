// Xuất bảng tiến độ ra CSV (Spec 10.4). Dữ liệu là đúng bảng giáo viên đang xem, đã qua kiểm quyền của API.
import type { ClassProgress } from '@gsec/content';
import { cellText } from './labels';

/**
 * Một ô CSV. Ô bắt đầu bằng = + - @ (kể cả sau khoảng trắng) bị Excel hiểu là công thức, nên thêm dấu nháy đơn phía trước:
 * tên học sinh là chữ tự do, không để nó chạy lệnh trên máy giáo viên.
 */
export function csvCell(s: string): string {
  const safe = /^\s*[=+\-@]|^[\t\r]/.test(s) ? `'${s}` : s;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/** Có BOM ở đầu để Excel đọc đúng tiếng Việt. */
export function progressCsv(p: ClassProgress): string {
  const rows = [
    ['Họ tên', 'Tên đăng nhập', ...p.tasks.map((t) => t.code)],
    ...p.students.map((s) => [s.name, s.username, ...s.cells.map(cellText)]),
  ];
  return `\uFEFF${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

export function download(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
