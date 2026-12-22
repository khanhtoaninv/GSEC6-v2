// Khóa mềm và Thang điểm (Kế hoạch v2 12.3 bước 3.5), chấm bằng nội dung thật của 60124, 60125, 60145, 60146.
import { defaultText, formDef, formTextKeys } from '@gsec/content';
import { TaskDoc } from '@gsec/content/private';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { graderFor } from './graders';
import type { ScaleGrader, SequenceGrader } from './types';
import { GradingError } from './errors';

function load<G>(code: string) {
  const doc = TaskDoc.parse(JSON.parse(readFileSync(new URL(`../../../content/gsec6-u1/${code}.json`, import.meta.url), 'utf8')));
  const def = formDef(doc.form);
  const texts = Object.fromEntries(formTextKeys(def.textGroups).map((k) => [k, defaultText(k) ?? '']));
  return { body: doc.body, t: { texts, params: def.params as Record<string, unknown> }, g: graderFor(doc.form) as G };
}
/** Trả lời lần lượt đơn vị 0, trả kết quả cuối. */
function tries(code: string, answers: string[]) {
  const { body, t, g } = load<SequenceGrader>(code);
  let state = g.init(body);
  let r = null as ReturnType<SequenceGrader['unit']> | null;
  for (const a of answers) {
    r = g.unit(body, state, 0, a, 'type', t);
    state = r.state;
  }
  return { r, state, body, t, g };
}

describe('60145 trả lời theo thẻ', () => {
  it.each([
    [0, 'His name is Nam.', true],
    [0, 'Nam', false],
    [0, 'His name is Minh Anh.', false],
    [1, "He's in class six A.", true],
    [2, 'It is his favourite, English!', true],
    [3, 'After school he plays football', true],
  ])('câu %i "%s": %s', (item, answer, want) => {
    const { body, t, g } = load<SequenceGrader>('60145');
    const state = { ...(g.init(body) as object), at: item };
    expect(g.unit(body, state, item, answer, 'speak', t).ok).toBe(want);
  });

  it('quá ngắn thì báo riêng; gợi ý ba bậc; lối ra chỉ từ lần chưa đạt thứ ba', () => {
    const { r, state, body, t, g } = tries('60145', ['Nam', 'His name is Minh.']);
    expect(r?.note).toBeUndefined();
    expect(tries('60145', ['Nam']).r?.note).toBe('short');
    expect(g.step(body, state, t)).toMatchObject({ tryNo: 3, exit: false, hint: 'Say: His name is ...', vi: expect.stringContaining('Name') });
    expect(() => g.moveOn?.(body, state, 0, true)).toThrow('Chưa được bỏ qua.');
    const third = g.unit(body, state, 0, 'I do not know it', 'type', t);
    expect(g.step(body, third.state, t)?.exit).toBe(true);
    const m = g.moveOn?.(body, third.state, 0, false);
    expect(m).toMatchObject({ done: false, label: 'practise', example: 'His name is Nam.' });
    expect(m?.reply).toBeUndefined();
    expect(() => g.unit(body, m?.state, 0, 'His name is Nam.', 'type', t)).toThrow(GradingError);
    expect(() => g.unit(body, m?.state, 1, ' ?! ', 'type', t)).toThrow('Câu trả lời trống.');
  });

  it('card kết thúc: câu hỏi, câu học sinh, câu mẫu chỉ ở câu bỏ qua; bỏ qua không tính là đúng lần đầu', () => {
    const { body, t, g, state } = tries('60145', ['x', 'y', 'z']);
    let s = g.moveOn?.(body, state, 0, false).state;
    expect(() => g.finish(body, s)).toThrow('Bài chưa xong.');
    for (const [i, a] of ['He is in class 6A.', 'His favourite subject is English.', 'He plays football after school.'].entries()) s = g.unit(body, s, i + 1, a, 'speak', t).state;
    const { core, units } = g.finish(body, s);
    expect(core).toMatchObject({ kind: 'scored', firstCount: 3, total: 4 });
    expect(core.items[0]).toEqual({ n: 1, answer: 'z', tries: 3, label: 'practise', example: 'His name is Nam.', prompt: "What's his name?" });
    expect(core.items[1]).not.toHaveProperty('example');
    expect(units.map((u) => [u.hintsUsed, u.inputMode])).toEqual([[3, 'type'], [0, 'speak'], [0, 'speak'], [0, 'speak']]);
  });
});

describe('60146 học sinh hỏi', () => {
  it.each([
    [0, "What's your friend's name?", true],
    [0, "What's her name?", true],
    [0, 'Your friend name is Mai', false],
    [0, 'Name?', false],
    [1, 'Which class is she in?', true],
    [1, 'What is she doing now?', false],
    [2, 'What is her favorite subject?', true],
    [3, 'What does she do after school?', true],
  ])('trường %i "%s": %s', (item, q, want) => {
    const { body, t, g } = load<SequenceGrader>('60146');
    const r = g.unit(body, { ...(g.init(body) as object), at: item }, item, q, 'type', t);
    expect(r.ok).toBe(want);
    // Câu trả lời của Coach chỉ có khi câu hỏi đạt.
    expect(r.reply !== undefined).toBe(want);
  });
  it('bỏ qua: câu hỏi mẫu kèm câu Coach trả lời để học sinh ghi vào sách; gợi ý mặc định khi thiếu', () => {
    const { body, t, g, state } = tries('60146', ['a b c d', 'a b c d', 'a b c d']);
    expect(g.moveOn?.(body, state, 0, false)).toMatchObject({ example: "What's your friend's name?", reply: "My friend's name is Mai." });
    const plain = { fields: [{ questionKeywords: ['name'], model: 'm', answer: 'a', accept: ['Tell me the name'] }] };
    const r = g.unit(plain, g.init(plain), 0, 'tell me', 'type', t);
    expect(g.step(plain, r.state, t)?.hint).toBe('Start with a question word.');
    expect(g.unit(plain, r.state, 0, 'Tell me the name.', 'type', t).ok).toBe(true);
  });
});

describe('Nói theo mẫu', () => {
  const read = (score: number, weak: string[] = []) => ({ score, weak, simulated: true });
  it('ngưỡng theo tên đơn vị; đúng bằng ngưỡng là đạt; số thấy trên máy quyết định', () => {
    for (const [code, pass] of [['60124', 70], ['60125', 70], ['60126', 65]] as const) {
      const { body, t, g } = load<ScaleGrader>(code);
      const at = (score: number) => g.apply(body, g.init(body), 0, read(score), t);
      expect([at(pass - 1).ok, at(pass - 0.4).ok, at(pass).ok]).toEqual([false, true, true]);
      expect(at(pass - 0.4).score).toBe(pass);
      expect(g.apply(body, g.init(body), 0, read(70), { ...t, params: {} }).ok).toBe(true);
    }
  });

  it('gửi chữ mẫu và số lần đã đọc; mẹo theo từ yếu; bậc 3 tiếng Việt của đơn vị; không lộ biến chưa điền', () => {
    const { body, t, g } = load<ScaleGrader>('60125');
    let s = { ...(g.init(body) as object), at: 1 } as unknown;
    expect(g.plan(body, s, 1)).toMatchObject({ reference: 'I study science on Monday.', retry: 0, sim: { score: 66 } });
    expect(() => g.plan(body, s, 0)).toThrow('Không phải đơn vị đang làm.');
    expect(g.step(body, s, t)).toBeNull();
    s = g.apply(body, s, 1, read(50, ['science', 'STUDY']), t).state;
    expect(g.step(body, s, t)).toMatchObject({ item: 1, tryNo: 2, exit: false, hint: 'Short, relaxed /ʌ/: st-u-dy.', vi: null });
    s = g.apply(body, s, 1, read(60), t).state;
    expect(g.plan(body, s, 1).retry).toBe(2);
    expect(g.step(body, s, t)).toMatchObject({ hint: 'Say it slowly, word by word. Look at the sentence in your book.', vi: 'Âm /ʌ/ ngắn trong study, Monday.' });
    const noTip = g.apply(body, { ...(g.init(body) as object) }, 0, read(10), t).state;
    expect(g.step(body, noTip, t)?.hint).toBe('Listen again and copy the sounds in <b>/ɑː/ and /ʌ/</b>.');
    const word = load<ScaleGrader>('60124');
    expect(word.g.step(word.body, word.g.apply(word.body, word.g.init(word.body), 0, read(10), word.t).state, word.t)?.hint).toContain('aaart');
  });

  it('Move on: từ lần thứ ba, hoặc ngay khi không chấm được; điểm lấy lần tốt nhất; trung bình bỏ đơn vị chưa chấm', () => {
    const { body, t, g } = load<ScaleGrader>('60125');
    let s = g.init(body);
    for (const x of [40, 62, 55]) {
      expect(() => g.moveOn(body, s, 0, false)).toThrow('Chưa được bỏ qua.');
      s = g.apply(body, s, 0, read(x), t).state;
    }
    expect(g.step(body, s, t)?.exit).toBe(true);
    const a = g.moveOn(body, s, 0, false);
    expect(a).toMatchObject({ label: 'practise', done: false });
    const b = g.moveOn(body, a.state, 1, true);
    expect(b.label).toBe('notChecked');
    const c = g.apply(body, b.state, 2, read(90), t);
    expect(c.label).toBe('first');
    expect(() => g.finish(body, c.state)).toThrow('Bài chưa xong.');
    const d = g.apply(body, c.state, 3, read(73), t);
    expect(d.done).toBe(true);
    const { core, units } = g.finish(body, d.state);
    expect(core).toMatchObject({ kind: 'scale', average: 75, simulated: true, firstCount: 2, total: 4 });
    expect(core.items.map((i) => i.score)).toEqual([62, undefined, 90, 73]);
    expect(core.items[0]?.fullLine).toBe('Our art class starts at nine.');
    expect(units.map((u) => [u.tries, u.hintsUsed, u.inputMode])).toEqual([[3, 3, 'speak'], [0, 0, 'speak'], [1, 0, 'speak'], [1, 0, 'speak']]);
  });

  it('không chấm được đơn vị nào: không có điểm trung bình', () => {
    const { body, g } = load<ScaleGrader>('60125');
    let s = g.init(body);
    for (let i = 0; i < 4; i++) s = g.moveOn(body, s, i, true).state;
    const { core } = g.finish(body, s);
    expect(core).not.toHaveProperty('average');
    expect(core).not.toHaveProperty('simulated');
  });
});
