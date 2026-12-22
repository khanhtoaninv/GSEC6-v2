import { describe, expect, it } from 'vitest';
import { CLASS_CODE, newClassCode, parseClassCode } from './classCode';

describe('mã lớp', () => {
  it('nhận chữ thường, khoảng trắng, gạch nối; từ chối ký tự dễ nhầm và sai độ dài', () => {
    expect(parseClassCode(' abc-d23 ')).toBe('ABCD23');
    for (const bad of ['', 'ABCD2', 'ABCD234', 'ABCD0O', 'ABCDI1', 'ABCDL2', 'ABCD2é']) expect(parseClassCode(bad), bad).toBeNull();
  });

  it('mã sinh ra đọc lại được; byte vượt bội số của bảng chữ bị bỏ, không làm lệch xác suất', () => {
    expect(CLASS_CODE.alphabet).toHaveLength(31);
    const feed = [255, 0, 30, 31, 248, 247, 1, 2, 3, 4, 5, 6];
    const code = newClassCode((n) => Uint8Array.from(feed.splice(0, n)));
    expect(code).toBe('A9A9BC');
    expect(parseClassCode(code)).toBe(code);
  });
});
