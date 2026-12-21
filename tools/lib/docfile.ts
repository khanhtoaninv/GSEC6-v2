// Ghi hoặc so tệp tài liệu sinh tự động.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './content';

/**
 * Ghi tệp tài liệu sinh tự động; với `--check` thì chỉ so với bản trong kho và thất bại nếu khác
 * (Kế hoạch v2 mục 6: tệp sinh ra phải khớp mã).
 */
export function writeOrCheck(relPath: string, content: string): void {
  const path = join(ROOT, relPath);
  const normalized = content.replace(/\r\n/g, '\n');
  if (process.argv.includes('--check')) {
    let current = '';
    try {
      current = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
    } catch {
      /* chưa có tệp */
    }
    if (current !== normalized) {
      console.error(`✗ ${relPath} khác mã hiện tại: chạy lại lệnh không có --check rồi xem thay đổi.`);
      process.exit(1);
    }
    console.warn(`${relPath} khớp mã.`);
    return;
  }
  writeFileSync(path, normalized, 'utf8');
  console.warn(`Đã ghi ${relPath}.`);
}
