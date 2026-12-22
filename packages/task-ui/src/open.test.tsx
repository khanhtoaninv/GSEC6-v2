// @vitest-environment happy-dom
// Bài mở do AI xét (Kế hoạch v2 12.3 bước 3.9–3.11): câu theo khung, đoạn văn, biểu mẫu, Study with AI.
import { defaultText, formDef, formTextKeys, type Finish, type FirstResponse, type FormId, type KeepResponse, type PublicTask, type RepairResponse, type RepairStep, type TranscribeResponse, type UnitResponse } from '@gsec/content';
import { RecorderError, type Recorder } from '@gsec/ui';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TaskView } from './TaskView';
import type { TaskApi, TaskCtx } from './types';

afterEach(cleanup);

const base = { title: 'x', intro: { heading: 'Task', body: 'Do it.' }, introVi: '' };
const textsOf = (form: FormId) => Object.fromEntries(formTextKeys(formDef(form).textGroups).map((k) => [k, defaultText(k) ?? '']));
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const noButton = (name: string | RegExp) => expect(screen.queryByRole('button', { name })).toBeNull();
const heading = (name: string) => screen.findByRole('heading', { name });
const box = (name?: string) => screen.getByRole<HTMLInputElement>('textbox', name ? { name } : undefined);
const type = (value: string) => {
  fireEvent.change(box(), { target: { value } });
  fireEvent.click(button('Submit'));
};
const queue = <T,>(xs: (T | Error)[]) => {
  const f = vi.fn();
  xs.forEach((x) => (x instanceof Error ? f.mockRejectedValueOnce(x) : f.mockResolvedValueOnce(x)));
  return f;
};
const apiError = (code: string) => Object.assign(new Error(code), { code });

function setup(task: PublicTask, api: Partial<Record<keyof TaskApi, ReturnType<typeof vi.fn>>>, over: Partial<TaskCtx> = {}) {
  const c: TaskCtx = {
    texts: textsOf(task.form),
    params: { stepMs: 0, modes: ['speak', 'type'], defaultMode: 'type', q2Sec: [5, 15] },
    api: { first: vi.fn(), repair: vi.fn(), save: vi.fn(), transcribe: vi.fn(), unit: vi.fn(), read: vi.fn(), keep: vi.fn(), ...api } as unknown as TaskApi,
    aiSimulated: true,
    onDone: vi.fn(),
    onReset: vi.fn(),
    ...over,
  };
  render(<TaskView task={task} ctx={c} />);
  return c;
}
/** Micro giả thu 1 giây, hoặc lỗi khi bắt đầu. */
function mic(error?: RecorderError) {
  const recorder: Recorder = {
    start: vi.fn(() => (error ? Promise.reject(error) : Promise.resolve())),
    stop: vi.fn(async () => ({ wav: new Blob(['x']), durationMs: 1000 })),
    cancel: vi.fn(),
  };
  return recorder;
}
const good = (item: number, over: Partial<UnitResponse> = {}): UnitResponse => ({ ok: true, item, label: 'ready', step: null, finish: null, met: [true], praise: null, ...over });
const bad = (item: number, tryNo: number, over: Partial<UnitResponse> = {}, canRetry = true): UnitResponse => ({
  ok: false,
  item,
  label: null,
  step: { item, n: item + 1, tryNo, hint: `hint ${tryNo - 1}`, vi: null, exit: true, canRetry },
  finish: null,
  ...over,
});
const openFinish = (over: Partial<Finish>): Finish => ({ kind: 'open', items: [], firstCount: 1, total: 2, next: null, unitDone: true, ...over });

describe('viết theo khung', () => {
  const task = { ...base, code: '60115', form: 'open.write', body: { frames: [{ stem: 'My school is ___.' }, { stem: 'I also have ___.' }] } } as PublicTask;
  const finish = openFinish({
    items: [
      { n: 1, answer: 'My school is big.', tries: 1, label: 'ready' },
      { n: 2, answer: 'A ruler', tries: 2, label: 'kept' },
    ],
    saved: { count: 2, code: '60116' },
  });

  it('khung câu trong card; chưa đạt thì You said, góp ý và giữ được ngay; xong ghi mã nhận, không có điểm', async () => {
    const unit = queue([good(0), bad(1, 2)]);
    const keep = queue<KeepResponse>([{ item: 1, label: 'kept', answer: 'A ruler', finish }]);
    const c = setup(task, { unit, keep });
    expect(screen.getByText('My school is ___.')).toBeTruthy();
    expect(screen.getByText('AI is simulated')).toBeTruthy();
    noButton('Keep my sentence');
    type('My school is big.');
    await heading('Sentence 2');
    type('A ruler');
    await screen.findByText('One thing to check.');
    expect(document.querySelector('.g-quote')?.textContent).toBe('You saidA ruler');
    expect(screen.getByText('hint 1')).toBeTruthy();
    expect(screen.getByText('1/3')).toBeTruthy();
    expect(box().value).toBe('');
    fireEvent.click(button('Keep my sentence'));
    await screen.findByText('60115 complete ✓');
    expect(keep).toHaveBeenCalledWith(1, false);
    expect(c.onDone).toHaveBeenCalledWith(finish);
    expect(screen.getByText('2 sentences saved for 60116')).toBeTruthy();
    fireEvent.click(button('See details'));
    expect(screen.getByText('Kept, with a note')).toBeTruthy();
    expect(screen.getByTestId('finish-card').textContent).not.toMatch(/\d+\/100|on the first try/);
  });

  it('góp ý thật của AI có nhãn AI; hết lần sửa thì chỉ còn Keep', async () => {
    const ai = bad(0, 2);
    setup(task, { unit: queue([{ ...ai, step: ai.step && { ...ai.step, ai: true } }, bad(0, 5, {}, false)]) }, { aiSimulated: false });
    expect(screen.queryByText('AI is simulated')).toBeNull();
    type('x');
    await screen.findByText('AI · 1/3');
    type('y');
    await screen.findByText('hint 4');
    expect(screen.queryByRole('textbox')).toBeNull();
    noButton('Submit');
    expect(button('Keep my sentence')).toBeTruthy();
  });

  it.each([
    ['service_down', /The AI checker is not working right now/],
    ['rate_limited', /You have used all your AI checks for today/],
  ])('AI lỗi %s: chữ còn trong ô, giữ bài chưa chấm để đi tiếp', async (code, text) => {
    const keep = queue<KeepResponse>([{ item: 0, label: 'notChecked', answer: 'My school is big.', finish: null }]);
    setup(task, { unit: queue<UnitResponse>([apiError(code)]), keep });
    type('My school is big.');
    await screen.findByText(text);
    expect(box().value).toBe('My school is big.');
    fireEvent.click(button('Keep my sentence'));
    await heading('Sentence 2');
    expect(keep).toHaveBeenCalledWith(0, true, { answer: 'My school is big.', mode: 'type' });
    noButton('Keep my sentence');
  });

  it('máy chủ trả lời chậm: gõ tiếp được, chữ gõ thêm ở lại khi sang câu sau và khi vào bước sửa', async () => {
    let answer: (r: UnitResponse) => void = () => undefined;
    const unit = vi.fn(() => new Promise<UnitResponse>((r) => (answer = r)));
    setup(task, { unit });
    const add = (value: string) => fireEvent.change(box(), { target: { value } });
    type('My school is big.');
    add('My school is big. I also');
    expect(box().value).toBe('My school is big. I also');
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(unit).toHaveBeenCalledTimes(1);
    answer(good(0));
    await heading('Sentence 2');
    expect(box().value).toBe('I also');
    type('I also ruler.');
    add('I also have a ruler.');
    answer(bad(1, 2));
    await screen.findByText('One thing to check.');
    expect(box().value).toBe('I also have a ruler.');
    // Không gõ thêm thì ô vẫn trống lại như trước.
    fireEvent.click(button('Submit'));
    answer(bad(1, 3));
    await screen.findByText('hint 2');
    expect(box().value).toBe('');
  });

  it('lỗi mạng: báo gửi lại, chưa cho giữ', async () => {
    setup(task, { unit: queue<UnitResponse>([new Error('x')]) });
    type('My school is big.');
    await screen.findByText(/Could not send/);
    noButton('Keep my sentence');
  });
});

describe('đoạn văn', () => {
  const task = {
    ...base,
    code: '60165',
    form: 'open.para',
    body: { cardTitle: 'MY SCHOOL', help: 'Write about your school.', words: { min: 40, max: 50 }, criteria: [{ short: 'Name', label: 'School name' }, { short: 'I like', label: 'One thing I like' }] },
  } as PublicTask;
  const cells = () => [...document.querySelectorAll('.g-criteria .g-cell')].map((x) => x.className.replace('g-cell', '').trim());

  it('dải tiêu chí thay thanh câu; đếm từ chỉ nhắc; đạt thì hiện đoạn văn và bảng tiêu chí', async () => {
    const finish = openFinish({
      items: [{ n: 1, answer: 'My school. I like it.', tries: 2, label: 'improved' }],
      criteria: [{ text: 'School name', label: 'improved' }, { text: 'One thing I like', label: 'ready' }],
      saved: { count: 1, code: '60166' },
    });
    setup(task, { unit: queue([bad(0, 2, { met: [false, true] }), good(0, { label: 'improved', met: [true, true], finish })]) });
    expect(await heading('MY SCHOOL')).toBeTruthy();
    expect(document.querySelector('.g-strip')).toBeNull();
    expect(cells()).toEqual(['', '']);
    expect(box().tagName).toBe('TEXTAREA');
    fireEvent.change(box(), { target: { value: 'I like it' } });
    expect(screen.getByText('3 words (the book asks for 40–50)')).toBeTruthy();
    fireEvent.click(button('Submit'));
    await screen.findByText('hint 1');
    expect(cells()).toEqual(['g-cell--fixed', 'g-cell--ok']);
    expect(screen.queryByText('Write about your school.')).toBeNull();
    type('My school. I like it.');
    await screen.findByText('60165 complete ✓');
    expect(cells()).toEqual(['g-cell--ok', 'g-cell--ok']);
    expect(document.querySelector('.g-review')?.textContent).toContain('My school. I like it.');
    expect(screen.getByText('Paragraph saved for 60166')).toBeTruthy();
    fireEvent.click(button('See details'));
    expect(screen.getAllByText('School name')).toHaveLength(1);
  });

  it('đọc đoạn bằng mic: You said là ô nhiều dòng, có đếm từ', async () => {
    const transcribe = queue<TranscribeResponse>([{ text: 'My school is big', simulated: false }]);
    const unit = queue([good(0)]);
    setup(task, { transcribe, unit }, { recorder: mic(), params: { modes: ['speak', 'type'], defaultMode: 'speak' } });
    fireEvent.click(button('Record'));
    fireEvent.click(await screen.findByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(box('You said').tagName).toBe('TEXTAREA'));
    expect(screen.getByText('4 words (the book asks for 40–50)')).toBeTruthy();
    fireEvent.click(button("✓ That's right"));
    await waitFor(() => expect(unit).toHaveBeenCalledWith(0, 'My school is big', 'speak'));
  });
});

describe('biểu mẫu', () => {
  const task = {
    ...base,
    code: '60154',
    form: 'open.form',
    body: { cardTitle: 'My plan', help: 'Language help', fields: [{ label: 'School', kind: 'choice', choices: ['Pine Hill', 'Green World'] }, { label: 'Reason', kind: 'text' }, { label: 'Activity', kind: 'text' }] },
  } as PublicTask;
  const step = (item: number, over: Partial<RepairStep> = {}): RepairStep => ({ item, n: item + 1, tryNo: 2, order: 1, count: 1, hint: 'hint', vi: null, locked: [], canRetry: true, ...over });
  const results = [
    { n: 1, answer: 'Pine Hill', ok: true },
    { n: 2, answer: 'It is big', ok: false },
    { n: 3, answer: 'play chess', ok: true },
  ];
  const finish = openFinish({ items: [{ n: 1, answer: 'Pine Hill', tries: 1, label: 'ready', prompt: 'School' }], saved: { count: 3, code: '60155' } });
  const fill = () => {
    fireEvent.click(button('Pine Hill'));
    fireEvent.change(box('Reason'), { target: { value: 'It is big' } });
    fireEvent.change(box('Activity'), { target: { value: 'play chess' } });
  };

  it('thiếu dòng thì nhắc trên nút; nộp một lần; dòng có góp ý sửa với chữ cũ nằm sẵn', async () => {
    const first = queue<FirstResponse>([{ results, step: step(1), finish: null }]);
    const repair = queue<RepairResponse>([{ ok: false, item: 1, step: step(1, { tryNo: 3, hint: 'hint 2' }), finish: null }, { ok: true, item: 1, step: null, finish }]);
    setup(task, { first, repair });
    fireEvent.click(button('Submit'));
    expect(screen.getByText('Fill in every line first')).toBeTruthy();
    expect(document.querySelectorAll('.t-note-line--missing')).toHaveLength(3);
    expect(first).not.toHaveBeenCalled();
    fill();
    fireEvent.keyDown(box('Reason'), { key: 'Enter' });
    expect(document.activeElement).toBe(box('Activity'));
    fireEvent.click(button('Submit'));
    await screen.findByText('1 to check');
    expect(first).toHaveBeenCalledWith(['Pine Hill', 'It is big', 'play chess']);
    expect(screen.getAllByRole('img', { name: /good|to check/ }).map((x) => x.textContent)).toEqual(['✓', '•', '✓']);
    expect(box('Reason').value).toBe('It is big');
    fireEvent.click(button('Submit'));
    await screen.findByText('hint 2');
    expect(screen.getByText('One thing to check.')).toBeTruthy();
    fireEvent.change(box('Reason'), { target: { value: 'It has a garden' } });
    fireEvent.click(button('Submit'));
    await screen.findByText('60154 complete ✓');
    expect(repair).toHaveBeenLastCalledWith(1, 'It has a garden');
    expect(screen.getByText('Saved for 60155')).toBeTruthy();
  });

  it('Keep it sang dòng kế rồi tới card kết thúc; hết lần sửa thì chỉ còn Keep it', async () => {
    const first = queue<FirstResponse>([{ results, step: step(1), finish: null }]);
    const keep = queue<KeepResponse>([{ item: 1, label: 'kept', step: step(2, { canRetry: false }), finish: null }, { item: 2, label: 'kept', step: null, finish }]);
    setup(task, { first, keep });
    fill();
    fireEvent.click(button('Submit'));
    fireEvent.click(await screen.findByRole('button', { name: 'Keep it' }));
    await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
    noButton('Submit');
    fireEvent.click(button('Keep it'));
    await screen.findByText('60154 complete ✓');
    expect(keep.mock.calls).toEqual([[1, false], [2, false]]);
  });

  it('AI lỗi: báo rõ, chữ còn nguyên, nộp chưa chấm được', async () => {
    const first = queue<FirstResponse>([apiError('service_down'), { results: results.map((r) => ({ ...r, ok: true })), step: null, finish }]);
    setup(task, { first });
    fill();
    fireEvent.click(button('Submit'));
    await screen.findByText(/The AI checker is not working right now/);
    fireEvent.click(button('Save without a check'));
    await screen.findByText('60154 complete ✓');
    expect(first).toHaveBeenLastCalledWith(['Pine Hill', 'It is big', 'play chess'], true);
    expect(screen.getByText('Looks good')).toBeTruthy();
  });

  it('mic nhỏ: mỗi lúc một mic, chữ điền vào đúng dòng; máy không có bộ ghi âm thì ẩn mic', async () => {
    const transcribe = queue<TranscribeResponse>([{ text: 'play football', simulated: false }, apiError('service_down')]);
    setup(task, { transcribe }, { recorder: mic() });
    noButton('Record: School');
    fireEvent.click(button('Record: Activity'));
    await screen.findByRole('button', { name: 'Stop: Activity' });
    expect(button('Record: Reason').disabled).toBe(true);
    expect(button('Submit').disabled).toBe(true);
    fireEvent.click(button('Stop: Activity'));
    await waitFor(() => expect(box('Activity').value).toBe('play football'));
    expect(transcribe).toHaveBeenCalledWith(2, expect.any(Blob));
    fireEvent.click(button('Record: Reason'));
    fireEvent.click(await screen.findByRole('button', { name: 'Stop: Reason' }));
    await screen.findByText('The mic is not working right now. Type this line.');
    expect(box('Reason').value).toBe('');
    cleanup();
    setup(task, {});
    noButton(/^Record/);
  });
});

describe('Study with AI', () => {
  const task = {
    ...base,
    code: '60116',
    form: 'open.talk',
    body: { time: '30–45 seconds', prompt: 'Talk about your school.', followUp: 'What do you like most?', sourceStyle: 'list', demoNotes: ['My school is big.'] },
  } as PublicTask;
  const source = { code: '60115', saved: true, lines: [{ text: 'My school is small.' }] };
  const begin = () => fireEvent.click(button('Start speaking · 30–45 seconds'));
  const sayIt = async (text: string) => {
    fireEvent.click(button('Record'));
    fireEvent.click(await screen.findByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(box('You said')).toBeTruthy());
    fireEvent.change(box('You said'), { target: { value: text } });
    fireEvent.click(button("✓ That's right"));
  };

  it('card nguồn → Start → hai câu hỏi trong card; góp ý, giữ bài trả bản tốt nhất; card kết thúc chỉ có nhãn', async () => {
    const finish = openFinish({
      items: [{ n: 1, answer: 'best talk', tries: 2, label: 'kept', prompt: 'Talk about your school.' }, { n: 2, answer: 'The library.', tries: 1, label: 'ready' }],
      criteria: [{ text: 'Main ideas', label: 'kept' }, { text: 'Pronunciation', label: 'notChecked' }],
    });
    const heard: TranscribeResponse = { text: '', simulated: true };
    const unit = queue([bad(0, 2, { praise: 'Nice start.' }), bad(0, 3), good(1, { praise: 'Lovely', finish })]);
    const keep = queue<KeepResponse>([{ item: 0, label: 'kept', answer: 'best talk', finish: null }]);
    setup(task, { unit, keep, transcribe: queue([heard, heard, heard]) }, { recorder: mic(), source });
    expect(screen.getByTestId('source-card').textContent).toMatch(/Your sentences · 60115Saved by you.*My school is small\./);
    expect(screen.queryByTestId('unit-card')).toBeNull();
    begin();
    await heading('Question 1');
    expect(screen.getByText('Talk about your school.')).toBeTruthy();
    expect(screen.getByText('Talk for 30–45 seconds.')).toBeTruthy();
    noButton('Type');
    await sayIt('best talk');
    await screen.findByText(/^Nice start\. Now talk again with the tip/);
    await sayIt('second talk');
    await screen.findByText('hint 2');
    fireEvent.click(button('Keep my talk'));
    await heading('Question 2');
    expect(screen.getByText('Answer in 5–15 seconds.')).toBeTruthy();
    fireEvent.click(button('1, kept'));
    expect([...document.querySelectorAll('.g-side')].map((x) => x.textContent)).toEqual(['CoachTalk about your school.', 'Youbest talk']);
    fireEvent.click(button('2, now'));
    await sayIt('The library.');
    await screen.findByText('60116 complete ✓');
    expect(screen.queryByTestId('source-card')).toBeNull();
    fireEvent.click(button('See details'));
    const text = screen.getByTestId('finish-card').textContent ?? '';
    expect(text).toContain('Not checked');
    expect(text).not.toMatch(/\d+\/100|first try|Good answer/);
  });

  it('chưa có bản lưu: Demo notes; micro bị chặn thì hiện ô gõ thay thế', async () => {
    const unit = queue([good(0)]);
    setup(task, { unit }, { recorder: mic(new RecorderError('blocked')), source: { ...source, saved: false } });
    expect(screen.getByTestId('source-card').textContent).toContain('Demo notes');
    begin();
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(button('Record'));
    await screen.findByText(/The microphone is blocked/);
    expect(screen.getByText('Or type what you said here.')).toBeTruthy();
    fireEvent.click(button('Submit'));
    expect(unit).not.toHaveBeenCalled();
    fireEvent.change(box(), { target: { value: 'My school is big.' } });
    fireEvent.click(button('Submit'));
    await waitFor(() => expect(unit).toHaveBeenCalledWith(0, 'My school is big.', 'type'));
  });

  it('máy không có bộ ghi âm: gõ luôn; API cũ không gửi source thì dùng ghi chú trong bài', async () => {
    setup(task, { unit: queue([good(0)]) }, {});
    expect(screen.getByTestId('source-card').textContent).toContain('My school is big.');
    begin();
    noButton('Record');
    type('My school is big.');
    await heading('Question 2');
  });
});
