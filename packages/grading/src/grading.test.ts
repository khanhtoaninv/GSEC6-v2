import { describe, expect, it } from 'vitest';
import {
  GradingError,
  currentStep,
  finishChoose,
  finishNoKey,
  firstTry,
  hintFor,
  initChoose,
  isDone,
  lockedFor,
  repair,
  same,
  saveChoice,
  tryLabel,
  type ChooseBody,
} from './index';

const T = { fallback: ['F1', 'F2', 'F3'] as const, viFromTry: 2 };

const matrix: ChooseBody = {
  labels: ['a', 'b', 'c'],
  items: [{ key: 'a', h: ['h1', 'h2', 'v3'] }, { key: 'b' }, { key: 'c' }],
  h: ['g1', 'g2', 'g3'],
  fullLines: ['L1', 'L2', 'L3'],
};

describe('nhãn và so sánh', () => {
  it('nhãn theo số lượt', () => {
    expect([1, 2, 3, 4, 9].map(tryLabel)).toEqual(['first', 'second', 'third', 'fourthPlus', 'fourthPlus']);
  });
  it('so sánh bỏ khoảng trắng, không phân biệt hoa thường', () => {
    expect(same(' A ', 'a')).toBe(true);
    expect(same(null, 'a')).toBe(false);
  });
});

describe('gợi ý theo bậc', () => {
  it('lần sửa 1 dùng bậc 1, không có tiếng Việt; từ lần 2 dùng bậc 2 và có tiếng Việt', () => {
    expect(hintFor(2, ['a', 'b', 'c'], undefined, T.fallback, 2)).toEqual({ hint: 'a', vi: null });
    expect(hintFor(3, ['a', 'b', 'c'], undefined, T.fallback, 2)).toEqual({ hint: 'b', vi: 'c' });
    expect(hintFor(6, ['a', 'b', 'c'], undefined, T.fallback, 2)).toEqual({ hint: 'b', vi: 'c' });
  });
  it('thiếu gợi ý riêng thì dùng gợi ý chung, rồi chữ mặc định của Task Form', () => {
    expect(hintFor(2, undefined, ['g1'], T.fallback, 2).hint).toBe('g1');
    expect(hintFor(3, [], [' '], T.fallback, 2)).toEqual({ hint: 'F2', vi: 'F3' });
    expect(hintFor(3, ['only'], undefined, T.fallback, 1)).toEqual({ hint: 'F2', vi: 'F3' });
  });
});

describe('Chọn · ma trận', () => {
  it('lượt đầu đúng hết thì xong ngay, không có bước sửa', () => {
    const { state, results } = firstTry(matrix, initChoose(matrix), ['a', 'B', 'c']);
    expect(results.map((r) => r.ok)).toEqual([true, true, true]);
    expect(currentStep(matrix, state, T)).toBeNull();
    expect(isDone(state)).toBe(true);
    const f = finishChoose(matrix, state);
    expect(f.firstCount).toBe(3);
    expect(f.items[0]).toEqual({ n: 1, answer: 'a', tries: 1, label: 'first', key: 'a', fullLine: 'L1' });
  });

  it('câu sai vào hàng sửa từ trái sang phải; lựa chọn sai bị khóa dần; gợi ý theo bậc', () => {
    let { state } = firstTry(matrix, initChoose(matrix), ['b', 'b', 'a']);
    let step = currentStep(matrix, state, T);
    expect(step).toEqual({ item: 0, n: 1, tryNo: 2, order: 1, count: 2, hint: 'h1', vi: null, locked: ['b'] });
    ({ state } = repair(matrix, state, 0, 'c'));
    step = currentStep(matrix, state, T);
    expect(step).toMatchObject({ item: 0, tryNo: 3, hint: 'h2', vi: 'v3', locked: ['b', 'c'] });
    const r = repair(matrix, state, 0, 'a');
    expect(r.ok).toBe(true);
    step = currentStep(matrix, r.state, T);
    expect(step).toMatchObject({ item: 2, order: 2, count: 2, hint: 'g1', locked: ['a'] });
    const done = repair(matrix, r.state, 2, 'c').state;
    const f = finishChoose(matrix, done);
    expect(f.items.map((x) => [x.tries, x.label])).toEqual([
      [3, 'third'],
      [1, 'first'],
      [2, 'second'],
    ]);
    expect(f.firstCount).toBe(1);
  });

  it('từ chối nộp sai thể thức', () => {
    const s = initChoose(matrix);
    expect(() => firstTry(matrix, s, ['a', 'b'])).toThrow(GradingError);
    expect(() => firstTry(matrix, s, ['a', 'b', 'z'])).toThrow(GradingError);
    const { state } = firstTry(matrix, s, ['b', 'b', 'c']);
    expect(() => firstTry(matrix, state, ['a', 'b', 'c'])).toThrow('Đã nộp lượt đầu.');
    expect(() => repair(matrix, state, 1, 'a')).toThrow('Không phải câu đang sửa.');
    expect(() => repair(matrix, state, 0, 'z')).toThrow('Lựa chọn không hợp lệ.');
    expect(() => repair(matrix, state, 0, 'b')).toThrow('Lựa chọn đã khóa.');
    expect(() => finishChoose(matrix, state)).toThrow('Bài chưa xong.');
    expect(currentStep(matrix, initChoose(matrix), T)).toBeNull();
  });
});

describe('Chọn · ngân hàng', () => {
  const bank11: ChooseBody = {
    bank: ['A', 'B', 'C'],
    reuse: 1,
    items: [{ key: 'A' }, { key: 'B' }, { key: 'C' }],
    fullLines: [],
  };

  it('không cho dùng một chữ quá số lần ở lượt đầu', () => {
    expect(() => firstTry(bank11, initChoose(bank11), ['A', 'A', 'C'])).toThrow('Dùng chữ quá số lần.');
  });

  it('ghép 1–1: chữ đã thuộc câu khác (đã đúng) bị khóa ở bước sửa', () => {
    const { state } = firstTry(bank11, initChoose(bank11), ['C', 'B', 'A']);
    expect(lockedFor(bank11, state, 0)).toEqual(['B', 'C']);
    const r = repair(bank11, state, 0, 'A');
    expect(r.ok).toBe(true);
    expect(currentStep(bank11, r.state, T)?.locked).toEqual(['A', 'B']);
  });

  it('dùng lại 2 lần (60121): chữ chỉ khóa khi đã đúng ở đủ 2 câu khác', () => {
    const b: ChooseBody = { bank: ['do', 'play'], reuse: 2, items: [{ key: 'do' }, { key: 'do' }, { key: 'play' }], fullLines: [] };
    const { state } = firstTry(b, initChoose(b), ['do', 'play', 'do']);
    expect(lockedFor(b, state, 1)).toEqual(['play']);
    expect(lockedFor(b, state, 2)).toEqual(['do']);
  });
});

describe('Chọn không khóa', () => {
  const b = { options: ['Help a classmate.', 'Keep tidy.'], allowOther: true };
  it('nhận lựa chọn có sẵn hoặc ý khác', () => {
    expect(saveChoice(b, 'help a classmate.')).toBe('Help a classmate.');
    expect(saveChoice(b, 'other', '  Plant a tree ')).toBe('Plant a tree');
    expect(finishNoKey('x')).toEqual({ kind: 'saved', items: [], firstCount: 0, total: 0, choice: 'x' });
  });
  it('từ chối ý khác khi không cho phép hoặc để trống', () => {
    expect(() => saveChoice({ ...b, allowOther: false }, 'other', 'x')).toThrow(GradingError);
    expect(() => saveChoice(b, 'other', '  ')).toThrow(GradingError);
  });
});
