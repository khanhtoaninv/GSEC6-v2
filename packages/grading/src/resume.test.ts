// Dựng lại bài làm dở (Spec 4.5): đủ để hiện lại màn đang làm, không có đáp án của câu chưa xong.
import { AttemptApi, type Resume } from '@gsec/content';
import { describe, expect, it } from 'vitest';
import { GRADERS } from './graders';
import type { BatchGrader, FormGrader, RubricGrader, ScaleGrader, SequenceGrader } from './types';

const t = { texts: {}, params: { viFromTry: 2, minWords: 3, pass: { default: 70 } } };
/** Đi qua lược đồ công khai như API, để trường lạ bị cắt đúng như thật. */
const wire = (r: Resume | null) => (r ? AttemptApi.Resume.parse(r) : null);
const verdict = (met: boolean, id = 'c1') => ({ praise: 'Nice start', criteria: [{ id, met }], tips: ['Say more.'] });

describe('khuôn Cả bài', () => {
  const choose = GRADERS['choose.matrix'] as BatchGrader;
  const b = { labels: ['a', 'b', 'c'], items: [{ key: 'a' }, { key: 'b' }, { key: 'c' }], fullLines: ['L-one', 'L-two', 'L-three'] };

  it('chưa nộp thì không có gì để làm tiếp; nộp rồi thì còn kết quả lượt đầu, câu đã sửa và bước đang sửa', () => {
    const fresh = choose.init(b);
    expect(choose.resume(b, fresh, t)).toBeNull();
    let { state } = choose.first(b, fresh, ['a', 'c', 'b']);
    state = choose.repair(b, state, 1, 'b').state;
    state = choose.repair(b, state, 2, 'a').state;
    const r = wire(choose.resume(b, state, t));
    expect(r).toEqual({
      flow: 'batch',
      results: [{ n: 1, answer: 'a', ok: true }, { n: 2, answer: 'c', ok: false }, { n: 3, answer: 'b', ok: false }],
      fixed: [null, 'b', null],
      last: 'a',
      step: choose.step(b, state, t),
    });
    expect(JSON.stringify(r)).not.toMatch(/"key"|L-/);
  });

  it('Sắp xếp: số trên ô là vị trí trong dãy; Điền chỗ trống: nhiều ô hiện thành một dòng', () => {
    const order = GRADERS['order.label'] as BatchGrader;
    const ob = { groups: [{ labels: ['1', '2', '3'], fixedFirst: true, key: ['3', '1', '2'], sentences: {} }] };
    const placed = order.first(ob, order.init(ob), ['2', '1']);
    expect(wire(order.resume(ob, placed.state, t))).toMatchObject({ results: placed.results });
    const blanks = GRADERS['short.blanks'] as BatchGrader;
    const bb = { items: [{ blanks: 2, accept: [['do'], ['wear']] }], fullLines: ['x'] };
    const filled = blanks.first(bb, blanks.init(bb), [['do', 'go']]);
    expect(wire(blanks.resume(bb, filled.state, t))).toMatchObject({ results: filled.results, last: 'do … go' });
  });

  it('biểu mẫu: chữ mới nhất của dòng đang sửa', () => {
    const form = GRADERS['open.form'] as FormGrader;
    const fb = { cardTitle: 'Card', help: 'Fill in.', fields: [{ label: 'Clubs', kind: 'text', count: 2 }] };
    expect(form.resume(fb, form.init(fb), t)).toBeNull();
    let { state } = form.first(fb, form.init(fb), ['chess'], verdict(false, 'f1'));
    state = form.repair(fb, state, 0, 'football', verdict(false, 'f1')).state;
    expect(wire(form.resume(fb, state, t))).toMatchObject({ results: [{ n: 1, answer: 'chess', ok: false }], last: 'football', step: { item: 0, tryNo: 3 } });
  });
});

describe('khuôn Từng đơn vị', () => {
  it('viết câu: câu đã xong kèm nhãn, câu chưa đạt gần nhất, không có câu đúng', () => {
    const g = GRADERS['short.sentence'] as SequenceGrader;
    const b = { items: [{ accept: ['I go.'] }, { accept: ['We play chess.'] }] };
    expect(g.resume(b, g.init(b), t)).toBeNull();
    let state = g.unit(b, g.init(b), 0, 'I go', 'type', t).state;
    expect(wire(g.resume(b, state, t))).toEqual({ flow: 'sequence', done: [{ answer: 'I go', label: 'first' }], step: null, last: null });
    state = g.unit(b, state, 1, 'We plays', 'type', t).state;
    const r = wire(g.resume(b, state, t));
    expect(r).toMatchObject({ step: { item: 1, tryNo: 2 }, last: { answer: 'We plays' } });
    expect(JSON.stringify(r)).not.toContain('chess');
  });

  it('Hỏi–đáp: câu mẫu chỉ có ở đơn vị đã Move on', () => {
    const g = GRADERS['open.dialog'] as SequenceGrader;
    const b = { questions: [{ q: 'Q1?', keywords: ['bus'], model: 'By the bus.' }, { q: 'Q2?', keywords: ['seven'], model: 'At seven sharp.' }] };
    let state = g.init(b);
    for (let i = 0; i < 3; i++) state = g.unit(b, state, 0, 'I do not know', 'type', t).state;
    state = g.moveOn?.(b, state, 0, false).state;
    state = g.unit(b, state, 1, 'I am not sure', 'type', t).state;
    const r = wire(g.resume(b, state, t));
    expect(r).toMatchObject({ done: [{ label: 'practise', example: 'By the bus.' }], last: { answer: 'I am not sure' } });
    expect(JSON.stringify(r)).not.toContain('seven');
  });

  it('Nói theo mẫu: điểm tốt nhất của đơn vị đã xong; chữ luyện đọc không lộ', () => {
    const g = GRADERS.repeat as ScaleGrader;
    const b = { unitName: 'Word', focusLabel: '/ɑː/', units: [{ text: 'smart', focus: ['smart'] }, { text: 'calm', focus: ['calm'] }], tips: {} };
    const read = (state: unknown, item: number, score: number) => g.apply(b, state, item, { score, weak: [], simulated: true }, t).state;
    const state = read(read(read(g.init(b), 0, 60), 0, 80), 1, 50);
    const r = wire(g.resume(b, state, t));
    expect(r).toMatchObject({ done: [{ label: 'second', score: 80 }], step: { item: 1, tryNo: 2 } });
    expect(JSON.stringify(r)).not.toMatch(/smart|calm/);
  });

  it('bài AI xét: bài gần nhất, lời khen, từng tiêu chí; không có điểm hay tiêu chí riêng', () => {
    const g = GRADERS['open.write'] as RubricGrader;
    const b = { frames: [{ stem: 'S1', rules: [{ label: 'R-secret', phrases: ['big'] }] }, { stem: 'S2', rules: [{ label: 'R-two', phrases: ['pen'] }] }] };
    expect(g.resume(b, g.init(b), t)).toBeNull();
    let state = g.apply(b, g.init(b), 0, 'My school.', 'type', verdict(false)).state;
    state = g.moveOn(b, state, 0, null).state;
    state = g.apply(b, state, 1, 'I have.', 'type', verdict(false)).state;
    const r = wire(g.resume(b, state, t));
    expect(r).toMatchObject({ done: [{ answer: 'My school.', label: 'kept' }], last: { answer: 'I have.', praise: 'Nice start', met: [false] }, step: { item: 1, exit: true } });
    expect(JSON.stringify(r)).not.toMatch(/R-secret|R-two|"score"/);
  });
});
