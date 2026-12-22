// Rubric AI (Kế hoạch v2 12.3 bước 3.5): câu theo khung, đoạn, bài nói, biểu mẫu; chấm bằng nội dung thật.
import { defaultText, formDef, formTextKeys, type FormId } from '@gsec/content';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyForm, applyFormRepair, countItems, finishForm, initForm, keepForm, planForm, planFormRepair, stepForm, type FormBody, type FormState } from './form';
import { applyRubric, finishRubric, fromPara, fromTalk, fromWrite, initRubric, keepRubric, planRubric, rubricLabel, stepRubric, type RubricAsk, type RubricSpec, type RubricState, type Verdict } from './rubric';

const bodyOf = (code: string) => (JSON.parse(readFileSync(new URL(`../../../content/gsec6-u1/${code}.json`, import.meta.url), 'utf8')) as { body: never }).body;
const textsOf = (form: FormId) => Object.fromEntries(formTextKeys(formDef(form).textGroups).map((k) => [k, defaultText(k) ?? '']));
/** AI giả lập: theo quy tắc của người soạn, tiêu chí không có quy tắc thì đạt. */
const sim = (ask: RubricAsk, tips: string[] = []): Verdict => ({ praise: null, criteria: ask.criteria.map((c) => ({ id: c.id, met: c.ruleMet ?? true })), tips });
const t = { fallback: ['f1', 'f2', 'f3'] as const, viFromTry: 2 };

function send(spec: RubricSpec, s: RubricState, item: number, answer: string, tips: string[] = []) {
  return applyRubric(spec, s, item, answer, 'type', sim(planRubric(spec, s, item, answer), tips));
}

describe('viết theo khung 60115', () => {
  const spec = fromWrite(bodyOf('60115'));
  it('đạt ngay là Ready, sửa rồi đạt là Improved, giữ là Kept; không có số điểm', () => {
    let s = initRubric(spec);
    s = send(spec, s, 0, 'My school is big.').state;
    const bad = send(spec, s, 1, 'There is a pen.');
    expect(bad.ok).toBe(false);
    expect(stepRubric(spec, bad.state, t)).toMatchObject({ item: 1, tryNo: 2, exit: true, canRetry: true, hint: expect.stringContaining('In my school bag'), vi: null });
    s = send(spec, bad.state, 1, 'In my school bag, I have a pen.').state;
    s = send(spec, s, 2, 'A ruler too').state;
    s = keepRubric(spec, s, 2);
    expect(() => finishRubric(spec, s)).toThrow('Bài chưa xong.');
    s = send(spec, s, 3, 'I feel happy at school.').state;
    const f = finishRubric(spec, s);
    expect(f.items.map((i) => i.label)).toEqual(['ready', 'improved', 'kept', 'ready']);
    expect(f.criteria?.map((c) => c.label)).toEqual(['ready', 'improved', 'kept', 'ready', 'ready']);
    expect(JSON.stringify(f)).not.toMatch(/score|average/);
  });

  it('góp ý của AI là bậc 1, lời sửa của người soạn là bậc 2, tiếng Việt từ lần sửa thứ hai', () => {
    const s1 = send(spec, initRubric(spec), 0, 'Big school', ['Start with My.']).state;
    expect(stepRubric(spec, s1, t)).toMatchObject({ hint: 'Start with My.', vi: null });
    const s2 = send(spec, s1, 0, 'Big school!', ['Start with My.']).state;
    expect(stepRubric(spec, s2, t)).toMatchObject({ hint: expect.stringContaining('Start with "My school is"'), vi: expect.stringContaining('Bắt đầu') });
  });

  it('sau 3 lần sửa không gọi AI nữa, chỉ còn Keep; chưa gửi lần nào thì chưa Keep được', () => {
    let s = initRubric(spec);
    expect(stepRubric(spec, s, t)).toBeNull();
    expect(() => keepRubric(spec, s, 0)).toThrow('Chưa có bài để giữ.');
    expect(() => planRubric(spec, s, 0, ' ')).toThrow('Câu trả lời trống.');
    expect(() => planRubric(spec, s, 1, 'x')).toThrow('Không phải phần đang làm.');
    for (let i = 0; i < 4; i++) {
      expect(i === 0 || stepRubric(spec, s, t)?.canRetry).toBe(true);
      s = send(spec, s, 0, `bad ${i}`).state;
    }
    expect(stepRubric(spec, s, t)?.canRetry).toBe(false);
    expect(() => planRubric(spec, s, 0, 'My school is big.')).toThrow('Đã hết lần sửa.');
    expect(rubricLabel(keepRubric(spec, s, 0), 0)).toBe('kept');
  });
});

describe('đoạn văn 60165', () => {
  const spec = fromPara(bodyOf('60165'));
  const full = "I study at Le Loi Secondary School. It's in Da Nang. It has a big library. Students can read there. I like my school.";
  it('đủ mọi nhóm của mọi tiêu chí mới đạt; số từ không tính', () => {
    expect(send(spec, initRubric(spec), 0, full).ok).toBe(true);
    const r = send(spec, initRubric(spec), 0, full.replace('Students can read there. ', ''));
    expect(r.ok).toBe(false);
    expect(stepRubric(spec, r.state, t)?.missing).toEqual(['c2']);
  });
  it('AI quyết định: quy tắc thiếu nhưng AI nhận thì đạt, và ngược lại', () => {
    const ask = planRubric(spec, initRubric(spec), 0, 'Something else');
    expect(ask).toMatchObject({ maxTips: 1, criteria: [{ ruleMet: false }, { ruleMet: false }, { ruleMet: false }] });
    const yes: Verdict = { praise: 'Nice.', criteria: ask.criteria.map((c) => ({ id: c.id, met: true })), tips: [] };
    expect(applyRubric(spec, initRubric(spec), 0, 'Something else', 'speak', yes).ok).toBe(true);
    expect(applyRubric(spec, initRubric(spec), 0, full, 'speak', { ...yes, criteria: [] }).ok).toBe(false);
  });
});

describe('bài nói 60116', () => {
  it('Question 1 ba tiêu chí, Question 2 một; phát âm lấy từ điểm máy chủ, không hỏi AI', () => {
    const weak = fromTalk(bodyOf('60116'), false);
    expect(weak.units.map((u) => u.criteria.length)).toEqual([3, 1]);
    const ask = planRubric(weak, initRubric(weak), 0, 'My school is big.');
    expect(ask).toMatchObject({ maxTips: 2, instructions: expect.stringContaining('grade 6'), criteria: [{ id: 'c1', ruleMet: null }, { id: 'c2', ruleMet: null }] });
    const r = applyRubric(weak, initRubric(weak), 0, 'My school is big.', 'speak', sim(ask));
    expect(stepRubric(weak, r.state, t)).toMatchObject({ missing: ['c3'], hint: 'f1' });
    for (const ok of [true, null]) {
      const spec = fromTalk(bodyOf('60116'), ok);
      expect(send(spec, initRubric(spec), 0, 'My school is big.').ok).toBe(true);
    }
  });
});

describe('biểu mẫu', () => {
  const texts = { texts: textsOf('open.form'), viFromTry: 2 };
  const submit = (b: FormBody, answers: string[]) => applyForm(b, initForm(b), answers, sim(planForm(b, initForm(b), answers)));
  const fix = (b: FormBody, s: FormState, item: number, a: string) => applyFormRepair(b, s, item, a, sim(planFormRepair(b, s, item, a)));

  it.each([
    ['library, garden and pool', 3],
    ['library / garden / pool', 3],
    ['a library; the garden & a pool.', 3],
    ['library, library, garden', 2],
    ['a science and computer room', 2],
    ['library', 1],
    [' , ', 0],
  ])('đếm mục "%s": %i', (line, n) => expect(countItems(line)).toBe(n));

  it('60175: thiếu một mục thì sửa đúng dòng đó, AI không đổi được; Keep it có ngay từ lần đầu', () => {
    const b = bodyOf('60175') as FormBody;
    const good = ['Rainbow School', 'near the sea', 'international', 'library, garden and pool', 'draw pictures', 'help friends', 'It is fun.'];
    expect(finishForm(b, submit(b, good)).items.every((i) => i.label === 'ready')).toBe(true);
    const answers = good.map((a, i) => (i === 3 ? 'library and garden' : a));
    expect(planForm(b, initForm(b), answers).criteria).toHaveLength(6);
    const s = submit(b, answers);
    expect(s.queue).toEqual([3]);
    expect(stepForm(b, s, texts)).toMatchObject({ item: 3, order: 1, count: 1, hint: 'This line needs 3 items.', canRetry: true });
    expect(planFormRepair(b, s, 3, 'a, b').criteria).toHaveLength(0);
    const again = fix(b, s, 3, 'library; garden');
    expect(again.ok).toBe(false);
    expect(stepForm(b, again.state, texts)?.vi).toContain('ba cơ sở vật chất');
    expect(finishForm(b, fix(b, again.state, 3, 'library, garden, gym').state).items[3]?.label).toBe('improved');
    const kept = finishForm(b, keepForm(s, 3));
    expect(kept).toMatchObject({ kind: 'open', firstCount: 6, total: 7 });
    expect(kept.items[3]).toMatchObject({ label: 'kept', prompt: 'Three facilities', answer: 'library and garden' });
  });

  it('60154: đối chiếu đúng trường đã chọn; chi tiết của trường khác không được nhận', () => {
    const b = bodyOf('60154') as FormBody;
    const mine = ['Pine Hill School', 'It has a small library.', 'I like it because it is quiet.', 'play basketball'];
    expect(submit(b, mine).queue).toEqual([]);
    const s = submit(b, ['Pine Hill School', 'It has a smart board', 'I like it.', 'join the art club']);
    expect(s.queue).toEqual([1, 3]);
    expect(stepForm(b, s, texts)).toMatchObject({ item: 1, hint: 'Check the text: this is not a fact about <b>Pine Hill School</b>.' });
    expect(submit(b, ['Green World School', 'It has a smart board', 'I like it.', 'join the art club']).queue).toEqual([]);
    const s2 = fix(b, s, 1, 'It is a boarding school').state;
    expect(stepForm(b, s2, texts)).toMatchObject({ item: 3, order: 2, count: 2 });
  });

  it('thể thức: dòng trống, trường lạ, thiếu dòng, sai thứ tự; hết 3 lần sửa chỉ còn Keep; AI chê dòng thường', () => {
    const b = bodyOf('60154') as FormBody;
    const good = ['Pine Hill School', 'a small library', 'quiet', 'basketball'];
    expect(() => submit(b, ['Pine Hill School', ' ', 'x', 'y'])).toThrow('Còn dòng trống.');
    expect(() => submit(b, ['My School', ...good.slice(1)])).toThrow('Lựa chọn không hợp lệ.');
    expect(() => submit(b, good.slice(1))).toThrow('Thiếu dòng.');
    const v: Verdict = { praise: null, criteria: [{ id: 'f3', met: false }], tips: [] };
    let s = applyForm(b, initForm(b), good, v);
    expect(s.queue).toEqual([2]);
    expect(() => planForm(b, s, good)).toThrow('Đã nộp lượt đầu.');
    expect(() => keepForm(s, 1)).toThrow('Không phải câu đang sửa.');
    expect(() => finishForm(b, s)).toThrow('Bài chưa xong.');
    expect(stepForm(b, s, texts)?.hint).toContain('Say why this school');
    for (let i = 0; i < 3; i++) s = applyFormRepair(b, s, 2, 'quiet', v).state;
    expect(stepForm(b, s, texts)?.canRetry).toBe(false);
    expect(() => planFormRepair(b, s, 2, 'x')).toThrow('Đã hết lần sửa.');
    expect(stepForm(b, keepForm(s, 2), texts)).toBeNull();
  });
});
