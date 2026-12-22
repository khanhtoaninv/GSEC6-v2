import { FORM_IDS } from '@gsec/content';
import { describe, expect, it } from 'vitest';
import type { BlanksBody } from './blanks';
import { accepted, normalize } from './compare';
import { GradingError } from './errors';
import { GRADERS, graderFor } from './graders';
import type { BatchGrader, SequenceGrader } from './types';
import type { OrderBody } from './order';
import type { SequenceBody } from './sequence';

const t = {
  texts: Object.fromEntries(['order', 'blanks', 'seq'].flatMap((g) => [1, 2, 3].map((i) => [`${g}.hint${i}`, `${g} ${i}`]))),
  params: { viFromTry: 2 },
};
const order = GRADERS['order.label'] as BatchGrader;
const blanks = GRADERS['short.blanks'] as BatchGrader;
const sentence = GRADERS['short.sentence'] as SequenceGrader;

describe('danh mục bộ chấm', () => {
  it('cả 14 dạng có bộ chấm; tên dạng lạ trả null', () => {
    expect(FORM_IDS.filter((f) => graderFor(f))).toHaveLength(14);
    expect(graderFor('open.future')).toBeNull();
  });
  it('thiếu tham số và chữ mặc định thì vẫn có bước sửa', () => {
    const b: BlanksBody = { items: [{ blanks: 1, accept: [['go']] }], fullLines: ['I go.'] };
    const { state } = blanks.first(b, blanks.init(b), [['x']]);
    expect(blanks.step(b, state, { texts: {}, params: {} })).toMatchObject({ tryNo: 2, hint: '' });
  });
});

describe('so câu trả lời', () => {
  it('bỏ hoa thường, dấu câu, khoảng trắng thừa, kiểu nháy', () => {
    expect(accepted('  usually i do my  homework after dinner ', ['Usually, I do my homework after dinner.'])).toBe(true);
    expect(accepted('We don’t have lessons', ["We don't have lessons."])).toBe(true);
    expect(accepted('Doesn`t play!', ["doesn't play"])).toBe(true);
  });
  it('7.15 và 7:15 như nhau, nhưng không gộp với 715', () => {
    expect(normalize('It starts at 7.15.')).toBe('it starts at 7:15');
    expect(accepted('at 7:15', ['at 7.15'])).toBe(true);
    expect(accepted('at 715', ['at 7.15'])).toBe(false);
  });
  it('không tự sửa chính tả; câu trống hoặc chỉ có dấu câu không đạt', () => {
    expect(accepted('He go to school', ['He goes to school.'])).toBe(false);
    expect(accepted('dont study', ["don't study"])).toBe(false);
    expect(accepted(' . ', ['.'])).toBe(false);
  });
});

describe('Sắp xếp · theo nhãn', () => {
  const b: OrderBody = {
    groups: [
      { name: 'A', labels: ['a', 'b', 'c'], key: ['b', 'c', 'a'], sentences: { a: 'S-a', b: 'S-b', c: 'S-c' }, placeHints: [['p1', 'p1b', 'p1v'], [], []], h: ['g1', 'g2', 'g3'] },
      { labels: ['1', '2', '3'], fixedFirst: true, key: ['3', '1', '2'], sentences: { '1': 'T1', '2': 'T2' } },
    ],
  };
  it('câu cố định không tính; mỗi vị trí báo số trong dãy của nó', () => {
    const r = order.first(b, order.init(b), ['b', 'c', 'a', '1', '2']);
    expect(r.results.map((x) => [x.n, x.ok])).toEqual([[1, true], [2, true], [3, true], [2, true], [3, true]]);
    expect(order.step(b, r.state, t)).toBeNull();
    const { core, units } = order.finish(b, r.state);
    expect(core).toMatchObject({ firstCount: 5, total: 5, groups: [{ name: 'A', order: ['b', 'c', 'a'], lines: ['S-b', 'S-c', 'S-a'], tries: 1, label: 'first' }, { order: ['3', '1', '2'], lines: ['', 'T1', 'T2'] }] });
    expect(core.groups?.[1]).not.toHaveProperty('name');
    expect(units).toHaveLength(5);
    expect(units[0]).toMatchObject({ tries: 1, hintsUsed: 0, inputMode: 'tap' });
  });
  it('sửa từng vị trí: khóa nhãn đã đúng chỗ và đã thử sai; gợi ý theo vị trí rồi tới dãy; nhãn lượt cộng dồn theo dãy', () => {
    let { state } = order.first(b, order.init(b), ['a', 'c', 'b', '2', '1']);
    expect(order.step(b, state, t)).toEqual({ item: 0, n: 1, tryNo: 2, order: 1, count: 4, hint: 'p1', vi: null, locked: ['a', 'c'] });
    ({ state } = order.repair(b, state, 0, 'b'));
    expect(order.step(b, state, t)).toMatchObject({ item: 2, n: 3, hint: 'g1', locked: ['b', 'c'] });
    ({ state } = order.repair(b, state, 2, 'a'));
    // Dãy 2: câu cố định luôn khóa; không có gợi ý riêng thì dùng chữ mặc định.
    expect(order.step(b, state, t)).toMatchObject({ item: 3, n: 2, hint: 'order 1', locked: ['2', '3'] });
    ({ state } = order.repair(b, state, 3, '1'));
    ({ state } = order.repair(b, state, 4, '2'));
    const { core } = order.finish(b, state);
    expect(core).toMatchObject({ firstCount: 1, total: 5 });
    expect(core.groups?.map((g) => [g.tries, g.label])).toEqual([[3, 'third'], [3, 'third']]);
  });
  it('thử sai thì nhãn đó khóa thêm, gợi ý lên bậc', () => {
    const one: OrderBody = { groups: [{ labels: ['a', 'b', 'c', 'd'], key: ['a', 'b', 'c', 'd'], sentences: {} }] };
    const { state } = order.first(one, order.init(one), ['b', 'c', 'd', 'a']);
    const r = order.repair(one, state, 0, 'c');
    expect(r.ok).toBe(false);
    expect(order.step(one, r.state, t)).toMatchObject({ tryNo: 3, hint: 'order 2', vi: 'order 3', locked: ['b', 'c'] });
  });
  it('từ chối sai thể thức', () => {
    const s = order.init(b);
    expect(() => order.first(b, s, ['a'])).toThrow('Thiếu vị trí.');
    expect(() => order.first(b, s, ['a', 'a', 'b', '1', '2'])).toThrow('Nhãn không hợp lệ.');
    expect(() => order.first(b, s, ['a', 'b', 'c', '3', '2'])).toThrow('Nhãn không hợp lệ.');
    expect(() => order.first(b, s, [['a'], 'b', 'c', '1', '2'])).toThrow('Sai kiểu câu trả lời.');
    const { state } = order.first(b, s, ['a', 'c', 'b', '1', '2']);
    expect(() => order.first(b, state, ['b', 'c', 'a', '1', '2'])).toThrow('Đã nộp lượt đầu.');
    expect(() => order.repair(b, state, 2, 'a')).toThrow('Không phải câu đang sửa.');
    expect(() => order.repair(b, state, 0, 'z')).toThrow('Nhãn không hợp lệ.');
    expect(() => order.repair(b, state, 0, 'c')).toThrow('Nhãn đã khóa.');
    expect(() => order.finish(b, state)).toThrow(GradingError);
  });
});

describe('Trả lời ngắn · điền chỗ trống', () => {
  const b: BlanksBody = {
    items: [
      { blanks: 1, accept: [["don't study", 'do not study']], h: ['h1', 'h2', 'h3'] },
      { blanks: 2, accept: [['Do'], ['wear']] },
    ],
    h: ['g1', 'g2', 'g3'],
    fullLines: ["I don't study art.", 'Do you wear a uniform?'],
  };
  it('nhận mọi cách viết; câu hai chỗ trống phải đúng cả hai', () => {
    const r = blanks.first(b, blanks.init(b), [['Do not study'], ['do', 'wears']]);
    expect(r.results).toEqual([
      { n: 1, answer: 'Do not study', ok: true },
      { n: 2, answer: 'do … wears', ok: false },
    ]);
    expect(blanks.step(b, r.state, t)).toMatchObject({ item: 1, tryNo: 2, hint: 'g1', locked: [] });
    const wrong = blanks.repair(b, r.state, 1, ['does', 'wear']);
    expect(wrong.ok).toBe(false);
    const right = blanks.repair(b, wrong.state, 1, ['do', 'wear']);
    const { core, units } = blanks.finish(b, right.state);
    expect(core).toMatchObject({ firstCount: 1, total: 2, items: [{ label: 'first' }, { tries: 3, label: 'third', answer: 'do … wear', fullLine: 'Do you wear a uniform?' }] });
    expect(units[1]).toEqual({ index: 1, answers: { first: ['do', 'wears'], final: ['do', 'wear'] }, tries: 3, label: 'third', hintsUsed: 2, inputMode: 'type' });
  });
  it('từ chối thiếu câu, thiếu chỗ trống, sai kiểu', () => {
    const s = blanks.init(b);
    expect(() => blanks.first(b, s, [['x']])).toThrow('Thiếu câu trả lời.');
    expect(() => blanks.first(b, s, [['x'], ['do']])).toThrow('Thiếu chỗ trống.');
    expect(() => blanks.first(b, s, [['x'], ['do', ' ']])).toThrow('Thiếu chỗ trống.');
    expect(() => blanks.first(b, s, ['x', 'y'])).toThrow('Sai kiểu câu trả lời.');
  });
});

describe('Từng đơn vị · câu', () => {
  const b: SequenceBody = {
    items: [
      { key: 'I study here.', accept: ['Here I study.'], why: 'w1', h: ['h1', 'h2', 'h3'] },
      { accept: ['He never arrives late.', 'Minh never arrives late.'] },
    ],
  };
  it('chấm từng câu theo thứ tự; sai thì có gợi ý theo bậc; đúng thì sang câu sau', () => {
    const s0 = sentence.init(b);
    expect(sentence.step(b, s0, t)).toBeNull();
    const a = sentence.unit(b, s0, 0, 'I here study', 'speak', t);
    expect(a).toMatchObject({ ok: false, done: false, label: null });
    expect(sentence.step(b, a.state, t)).toEqual({ item: 0, n: 1, tryNo: 2, hint: 'h1', vi: null });
    const c = sentence.unit(b, a.state, 0, 'here i study', 'type', t);
    expect(c).toMatchObject({ ok: true, done: false, label: 'second' });
    expect(() => sentence.unit(b, c.state, 0, 'here i study', 'type', t)).toThrow('Không phải câu đang làm.');
    expect(() => sentence.unit(b, c.state, 1, '  ', 'type', t)).toThrow('Câu trả lời trống.');
    expect(() => sentence.finish(b, c.state)).toThrow('Bài chưa xong.');
    const d = sentence.unit(b, c.state, 1, 'Minh never arrives late', 'speak', t);
    expect(d.done).toBe(true);
    const { core, units } = sentence.finish(b, d.state);
    expect(core).toMatchObject({ firstCount: 1, total: 2, items: [{ tries: 2, fullLine: 'I study here.', why: 'w1' }, { label: 'first', fullLine: 'He never arrives late.' }] });
    expect(core.items[1]).not.toHaveProperty('why');
    expect(units.map((u) => [u.inputMode, u.hintsUsed])).toEqual([['type', 1], ['speak', 0]]);
    expect(units[0]?.answers).toMatchObject({ first: 'I here study', final: 'here i study' });
    expect(() => sentence.unit(b, d.state, 2, 'x', 'type', t)).toThrow(GradingError);
  });
});
