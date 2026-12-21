import { describe, expect, it } from 'vitest';
import { isShortCode, resolveShortCode } from './shortCode';

const codes = ['60111', '60112', '61111', '70111', '60121', '60180', 'xx'];

describe('resolveShortCode', () => {
  it('một mã khớp trong khối thì mở mã đó', () => {
    expect(resolveShortCode('121', 6, codes)).toEqual({ kind: 'one', code: '60121' });
  });
  it('nhiều mã khớp (Unit 1 và Unit 11) thì trả danh sách đã sắp xếp', () => {
    expect(resolveShortCode('111', 6, codes)).toEqual({ kind: 'many', codes: ['60111', '61111'] });
  });
  it('chỉ tìm trong khối hiện tại', () => {
    expect(resolveShortCode('111', 7, codes)).toEqual({ kind: 'one', code: '70111' });
  });
  it('không khớp thì trả none', () => {
    expect(resolveShortCode('199', 6, codes)).toEqual({ kind: 'none' });
  });
  it('bỏ qua mã báo cáo và mã sai trong danh sách', () => {
    expect(resolveShortCode('180', 6, codes)).toEqual({ kind: 'none' });
  });
  it('bỏ mã trùng', () => {
    expect(resolveShortCode('112', 6, ['60112', '60112'])).toEqual({ kind: 'one', code: '60112' });
  });
  it('đầu vào không phải 3 chữ số thì trả none', () => {
    expect(resolveShortCode('12', 6, codes)).toEqual({ kind: 'none' });
    expect(isShortCode('1234')).toBe(false);
    expect(isShortCode(' 123 ')).toBe(true);
  });
});
