import { describe, expect, it } from 'vitest';
import {
  formatCode,
  isValidAddress,
  lessonReportCode,
  parseCode,
  parseTaskCode,
  unitReportCode,
} from './code';

describe('parseCode', () => {
  it('tách mã bài 60171 thành khối 6, Unit 1, Lesson 7, Task 1', () => {
    expect(parseCode('60171')).toEqual({
      ok: true,
      value: { kind: 'task', code: '60171', grade: 6, unit: 1, lesson: 7, taskNo: 1 },
    });
  });

  it('bỏ khoảng trắng hai đầu', () => {
    expect(parseCode(' 91299 ').ok).toBe(true);
  });

  it('nhận biên trên: khối 9, Unit 99, Lesson 9, Task 9', () => {
    const r = parseCode('99999');
    expect(r.ok && r.value.kind === 'task' && r.value.unit === 99).toBe(true);
  });

  it.each([
    ['6011', 'format'],
    ['601111', 'format'],
    ['6a111', 'format'],
    ['', 'format'],
    ['50111', 'grade'],
    ['00111', 'grade'],
    ['60011', 'unit'],
    ['60001', 'unit'],
    ['60101', 'lesson'],
  ])('từ chối %s (%s)', (input, error) => {
    expect(parseCode(input)).toEqual({ ok: false, error });
  });

  it('nhận mã báo cáo Lesson và Unit', () => {
    expect(parseCode('60110')).toEqual({
      ok: true,
      value: { kind: 'lessonReport', code: '60110', grade: 6, unit: 1, lesson: 1 },
    });
    expect(parseCode('60100')).toEqual({
      ok: true,
      value: { kind: 'unitReport', code: '60100', grade: 6, unit: 1 },
    });
  });
});

describe('parseTaskCode', () => {
  it('trả về địa chỉ cho mã bài', () => {
    expect(parseTaskCode('60186')).toEqual({
      code: '60186',
      grade: 6,
      unit: 1,
      lesson: 8,
      taskNo: 6,
    });
  });
  it('trả về null cho mã báo cáo và mã sai', () => {
    expect(parseTaskCode('60180')).toBeNull();
    expect(parseTaskCode('60100')).toBeNull();
    expect(parseTaskCode('abcde')).toBeNull();
  });
});

describe('formatCode', () => {
  it('đệm Unit thành 2 chữ số', () => {
    expect(formatCode({ grade: 6, unit: 1, lesson: 5, taskNo: 5 })).toBe('60155');
    expect(formatCode({ grade: 9, unit: 12, lesson: 3, taskNo: 4 })).toBe('91234');
  });
  it.each([
    { grade: 5, unit: 1, lesson: 1, taskNo: 1 },
    { grade: 10, unit: 1, lesson: 1, taskNo: 1 },
    { grade: 6, unit: 0, lesson: 1, taskNo: 1 },
    { grade: 6, unit: 100, lesson: 1, taskNo: 1 },
    { grade: 6, unit: 1, lesson: 0, taskNo: 1 },
    { grade: 6, unit: 1, lesson: 1, taskNo: 0 },
    { grade: 6, unit: 1, lesson: 1, taskNo: 10 },
    { grade: 6.5, unit: 1, lesson: 1, taskNo: 1 },
  ])('ném lỗi khi ngoài giới hạn %o', (a) => {
    expect(isValidAddress(a)).toBe(false);
    expect(() => formatCode(a)).toThrow(RangeError);
  });
  it('khứ hồi với parseTaskCode', () => {
    const a = { grade: 7, unit: 23, lesson: 4, taskNo: 2 };
    expect(parseTaskCode(formatCode(a))).toEqual({ code: '72342', ...a });
  });
});

describe('mã báo cáo', () => {
  it('Lesson: G UU L 0', () => {
    expect(lessonReportCode(6, 1, 3)).toBe('60130');
    expect(lessonReportCode(8, 42, 9)).toBe('84290');
  });
  it('Unit: G UU 0 0', () => {
    expect(unitReportCode(6, 1)).toBe('60100');
    expect(unitReportCode(9, 99)).toBe('99900');
  });
  it('ném lỗi khi Unit ngoài giới hạn', () => {
    expect(() => unitReportCode(6, 0)).toThrow(RangeError);
  });
});
