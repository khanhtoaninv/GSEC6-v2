// Bộ chấm các bài mở theo giao diện chung (Kế hoạch v2 12.3 bước 3.9–3.11), dùng nội dung thật.
import { defaultText, formDef, formTextKeys, type FormId } from '@gsec/content';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { graderFor } from './graders';
import type { RubricAsk, Verdict } from './rubric';
import type { FormGrader, RubricGrader } from './types';

const bodyOf = (code: string) => (JSON.parse(readFileSync(new URL(`../../../content/gsec6-u1/${code}.json`, import.meta.url), 'utf8')) as { body: unknown }).body;
const textsOf = (form: FormId) => ({ texts: Object.fromEntries(formTextKeys(formDef(form).textGroups).map((k) => [k, defaultText(k) ?? ''])), params: { viFromTry: 2 } });
const sim = (ask: RubricAsk, over: Partial<Verdict> = {}): Verdict => ({ praise: null, criteria: ask.criteria.map((c) => ({ id: c.id, met: c.ruleMet ?? true })), tips: [], ...over });
const rubric = (form: FormId) => graderFor(form) as RubricGrader;

describe('viết theo khung và đoạn văn', () => {
  it('60115: mỗi câu một nhãn, card kết thúc không có bảng tiêu chí; giữ thì trả bản cuối', () => {
    const g = rubric('open.write');
    const b = bodyOf('60115');
    let s = g.init(b);
    const send = (item: number, a: string) => {
      const r = g.apply(b, s, item, a, 'type', sim(g.plan(b, s, item, a)));
      s = r.state;
      return r;
    };
    expect(send(0, 'My school is big.')).toMatchObject({ ok: true, label: 'ready', done: false, met: [true] });
    expect(send(1, 'A pen')).toMatchObject({ ok: false, label: null, met: [false] });
    send(1, 'Two pens');
    const kept = g.moveOn(b, s, 1, null);
    expect(kept).toMatchObject({ label: 'kept', answer: 'Two pens', done: false });
    s = g.moveOn(b, kept.state, 2, { answer: 'I also have a ruler.', mode: 'speak' }).state;
    expect(send(3, 'I feel happy at school.').done).toBe(true);
    const { core, units } = g.finish(b, s);
    expect(core).not.toHaveProperty('criteria');
    expect(core.items.map((i) => i.label)).toEqual(['ready', 'kept', 'notChecked', 'ready']);
    expect(units.map((u) => [u.tries, u.hintsUsed, u.inputMode])).toEqual([[1, 0, 'type'], [2, 2, 'type'], [1, 0, 'speak'], [1, 0, 'type']]);
  });
  it('60165: `met` theo thứ tự tiêu chí; bài chưa chấm được thì mọi tiêu chí Not checked', () => {
    const g = rubric('open.para');
    const b = bodyOf('60165');
    const text = 'I like my school.';
    const r = g.apply(b, g.init(b), 0, text, 'type', sim(g.plan(b, g.init(b), 0, text)));
    expect(r.met).toEqual([false, false, true]);
    const s = g.moveOn(b, g.init(b), 0, { answer: text, mode: 'type' }).state;
    expect(g.finish(b, s).core.criteria?.map((c) => c.label)).toEqual(['notChecked', 'notChecked', 'notChecked']);
    expect(() => g.moveOn(b, g.init(b), 0, { answer: ' ', mode: 'type' })).toThrow('Câu trả lời trống.');
    expect(() => g.moveOn(b, g.init(b), 0, null)).toThrow('Chưa có bài để giữ.');
  });
});

describe('bài nói 60116', () => {
  const g = rubric('open.talk');
  const b = bodyOf('60116');
  const t = textsOf('open.talk');
  const note = (s: unknown, score: number | null) => g.sound?.note(s, score);

  it('phát âm chỉ cần ở Question 1; điểm dưới 70 thì gợi ý nói rõ hơn, không nhắc thêm ý', () => {
    expect([0, 1].map((i) => g.sound?.needs(b, i))).toEqual([true, false]);
    const s = note(g.init(b), 69);
    const r = g.apply(b, s, 0, 'My school is big.', 'speak', sim(g.plan(b, s, 0, 'x')));
    expect(r).toMatchObject({ ok: false, met: [true, true, false] });
    expect(g.step(b, r.state, t)?.hint).toContain('clearly');
    expect(g.apply(b, note(g.init(b), 70), 0, 'x', 'speak', sim(g.plan(b, s, 0, 'x'))).ok).toBe(true);
  });
  it('gõ thay vì nói, hoặc không chấm được phát âm: Not checked, không tính là thiếu', () => {
    for (const [mode, score] of [['type', 20], ['speak', null]] as const) {
      const s = note(g.init(b), score);
      const r = g.apply(b, s, 0, 'My school is big.', mode, sim(g.plan(b, s, 0, 'x')));
      expect(r.ok).toBe(true);
      const end = g.apply(b, r.state, 1, 'The library.', 'speak', sim(g.plan(b, r.state, 1, 'x')));
      expect(g.finish(b, end.state).core.criteria?.map((c) => c.label)).toEqual(['ready', 'ready', 'notChecked', 'ready']);
    }
  });
  it('giữ bài thì lấy lần nói tốt nhất; See details có câu hỏi, không có điểm', () => {
    const say = (s: unknown, a: string, missing: string[]) => {
      const ask = g.plan(b, s, 0, a);
      return g.apply(b, s, 0, a, 'speak', { praise: 'Nice.', criteria: ask.criteria.map((c) => ({ id: c.id, met: !missing.includes(c.id) })), tips: ['Add one idea.'] });
    };
    const one = say(g.init(b), 'better', ['c1']);
    expect(one.praise).toBe('Nice.');
    expect(g.step(b, one.state, t)).toMatchObject({ hint: 'Add one idea.', ai: true });
    const two = say(one.state, 'worse', ['c1', 'c2']);
    const kept = g.moveOn(b, two.state, 0, null);
    expect(kept).toMatchObject({ label: 'kept', answer: 'better' });
    const end = g.apply(b, kept.state, 1, 'x', 'speak', sim(g.plan(b, kept.state, 1, 'x')));
    const { core } = g.finish(b, end.state);
    expect(core.items[0]).toMatchObject({ answer: 'better', prompt: expect.stringContaining('Talk about your school') });
    expect(core.criteria?.map((c) => c.label)).toEqual(['kept', 'ready', 'notChecked', 'ready']);
    expect(JSON.stringify(core)).not.toMatch(/"(score|sound|average)"/);
  });
});

describe('biểu mẫu', () => {
  const g = graderFor('open.form') as FormGrader;
  const b = bodyOf('60154');
  const answers = ['Pine Hill School', 'It has a smart board', 'It is quiet.', 'play basketball'];

  it('AI không dùng được: dòng có quy tắc vẫn chấm, dòng cần AI ghi Not checked', () => {
    const r = g.first(b, g.init(b), answers, null);
    expect(r.results.map((x) => x.ok)).toEqual([true, false, true, true]);
    const done = g.keep(r.state, 1);
    expect(g.step(b, done, textsOf('open.form'))).toBeNull();
    const { core, units } = g.finish(b, done);
    expect(core.items.map((i) => i.label)).toEqual(['ready', 'kept', 'notChecked', 'ready']);
    expect(units.map((u) => u.inputMode)).toEqual(['tap', 'type', 'type', 'type']);
    expect(() => g.first(b, g.init(b), answers.slice(1), null)).toThrow('Thiếu dòng.');
    expect(() => g.first(b, g.init(b), [['x'], ...answers.slice(1)], null)).toThrow('Sai kiểu câu trả lời.');
  });
  it('mic: mọi dòng chữ lúc chưa nộp, sau đó chỉ dòng đang sửa; dòng lựa chọn không có mic', () => {
    const s = g.init(b);
    expect([0, 1, 2, 3, 9].map((i) => g.hears(b, s, i))).toEqual([false, true, true, true, false]);
    const { state } = g.first(b, s, answers, sim(g.plan(b, s, answers)));
    expect([1, 2].map((i) => g.hears(b, state, i))).toEqual([true, false]);
  });
});
