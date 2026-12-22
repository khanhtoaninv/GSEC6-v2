// @vitest-environment happy-dom
// Nói theo mẫu và Khóa mềm (Kế hoạch v2 12.3 bước 3.7, 3.8): 60124–60126, 60145, 60146.
import { defaultText, formDef, formTextKeys, type Finish, type FormId, type KeepResponse, type PublicTask, type ReadResponse, type UnitResponse } from '@gsec/content';
import { RecorderError, manualClock, simulatedRecorder, type Recorder, type StartOptions, type Voice } from '@gsec/ui';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TaskView } from './TaskView';
import type { TaskApi, TaskCtx } from './types';

afterEach(cleanup);

const base = { title: 'x', intro: { heading: 'Task', body: 'Do it.' }, introVi: '' };
const textsOf = (form: FormId) => Object.fromEntries(formTextKeys(formDef(form).textGroups).map((k) => [k, defaultText(k) ?? '']));
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const noButton = (name: string | RegExp) => expect(screen.queryByRole('button', { name })).toBeNull();
const heading = (name: string) => screen.findByRole('heading', { name });

function setup(task: PublicTask, api: Partial<Record<keyof TaskApi, ReturnType<typeof vi.fn>>>, over: Partial<TaskCtx> = {}) {
  const c: TaskCtx = {
    texts: textsOf(task.form),
    params: { stepMs: 0, modes: ['speak', 'type'], defaultMode: 'type' },
    api: { first: vi.fn(), repair: vi.fn(), save: vi.fn(), transcribe: vi.fn(), unit: vi.fn(), read: vi.fn(), keep: vi.fn(), ...api } as unknown as TaskApi,
    onDone: vi.fn(),
    onReset: vi.fn(),
    ...over,
  };
  const view = render(<TaskView task={task} ctx={c} />);
  return { c, view };
}
const queue = <T,>(xs: (T | Error)[]) => {
  const f = vi.fn();
  xs.forEach((x) => (x instanceof Error ? f.mockRejectedValueOnce(x) : f.mockResolvedValueOnce(x)));
  return f;
};
const apiError = (code: string) => Object.assign(new Error(code), { code });
const step = (item: number, tryNo: number, exit = false) => ({ item, n: item + 1, tryNo, hint: `hint ${tryNo - 1}`, vi: null, exit });

describe('Nói theo mẫu', () => {
  const task = {
    ...base,
    code: '60125',
    form: 'repeat',
    body: { unitName: 'Sentence', focusLabel: '/ɑː/', units: [{}, {}], audio: { segments: [{ label: '1', start: 0, end: 4 }, { label: '2', start: 5, end: 9 }] } },
  } as PublicTask;
  const scale: Finish = {
    kind: 'scale',
    items: [
      { n: 1, answer: null, tries: 3, label: 'practise', fullLine: 'Our art class.', score: 62 },
      { n: 2, answer: null, tries: 1, label: 'first', fullLine: 'I study.', score: 90 },
    ],
    firstCount: 1,
    total: 2,
    average: 76,
    simulated: true,
    next: null,
    unitDone: true,
  };
  const passed = (item: number, score: number, over: Partial<ReadResponse> = {}): ReadResponse => ({ ok: true, item, score, label: 'first', step: null, finish: null, simulated: true, ...over });
  const failed = (item: number, score: number, tryNo: number): ReadResponse => ({ ok: false, item, score, label: null, step: step(item, tryNo, tryNo >= 4), finish: null, simulated: true });

  /** Micro giả: bản thu 1 giây, hoặc lỗi khi bắt đầu. */
  function mic(startError?: RecorderError) {
    let opts: StartOptions | undefined;
    const wav = new Blob(['x'], { type: 'audio/wav' });
    const recorder: Recorder = {
      start: vi.fn((o?: StartOptions) => {
        opts = o;
        return startError ? Promise.reject(startError) : Promise.resolve();
      }),
      stop: vi.fn(async () => ({ wav, durationMs: 1000 })),
      cancel: vi.fn(),
    };
    return { recorder, wav, opts: () => opts };
  }
  const readAloud = async () => {
    fireEvent.click(button('Record'));
    fireEvent.click(await screen.findByRole('button', { name: 'Stop' }));
  };

  it('card nghe mẫu nằm trên card đang làm; không có chữ luyện đọc; đạt thì sang đơn vị sau, ô hiện điểm', async () => {
    const m = mic();
    const read = queue([passed(0, 84), failed(1, 62, 2), passed(1, 90, { label: 'second', finish: scale })]);
    const { c } = setup(task, { read }, { recorder: m.recorder });
    const cards = document.querySelectorAll('.g-card');
    expect([...cards].map((x) => x.getAttribute('data-testid'))).toEqual(['model-card', 'unit-card']);
    expect(screen.getByText(/Read sentence 1 from your book\./)).toBeTruthy();
    expect(screen.getByText('Tap the mic, then read aloud')).toBeTruthy();
    await readAloud();
    await heading('Sentence 2');
    expect(read).toHaveBeenCalledWith(0, m.wav);
    expect(m.opts()?.maxMs).toBe(30_000);
    expect(button('1 84, correct')).toBeTruthy();
    expect(screen.queryByRole('img', { name: 'Score 84/100' })).toBeNull();

    await readAloud();
    await screen.findByText('hint 1');
    expect(screen.getByText('Not yet.')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Score 62/100' }).className).not.toContain('--ok');
    expect(button('Play my recording')).toBeTruthy();
    noButton(/Move on/);
    // Xem lại đơn vị 1 rồi quay về: điểm và gợi ý còn nguyên.
    fireEvent.click(button('1 84, correct'));
    expect(screen.getByText('Score 84/100')).toBeTruthy();
    fireEvent.click(button('2, now'));
    expect(screen.getByText('hint 1')).toBeTruthy();

    fireEvent.click(button('Record'));
    expect(screen.queryByText('Not yet.')).toBeNull();
    expect(screen.queryByRole('img', { name: /Score/ })).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Stop' }));
    await screen.findByText('60125 complete ✓');
    expect(c.onDone).toHaveBeenCalledWith(scale);
    expect(screen.getByText(/Average score 76\/100/).textContent).toContain('simulated');
    expect(screen.queryByTestId('model-card')).toBeNull();
    fireEvent.click(button('See details'));
    expect(screen.getByText('Our art class.')).toBeTruthy();
    expect(screen.getByText('62/100 · practise').className).toContain('kept');
    expect(screen.getByText('90/100').className).toContain('ok');
    expect(screen.getByText('Tap a number to look back at your scores.')).toBeTruthy();
  });

  it('Move on hiện từ lần chưa đạt thứ ba; điểm tốt nhất nằm trong ô', async () => {
    const keep = queue<KeepResponse>([{ item: 0, label: 'practise', score: 62, finish: null }]);
    setup(task, { read: queue([failed(0, 40, 2), failed(0, 62, 3), failed(0, 55, 4)]), keep }, { recorder: mic().recorder });
    for (const n of [1, 2, 3]) {
      noButton(/Move on/);
      await readAloud();
      await screen.findByText(`hint ${n}`);
    }
    fireEvent.click(button('Move on · practise later'));
    await heading('Sentence 2');
    expect(keep).toHaveBeenCalledWith(0, false);
    expect(button('1 62, kept')).toBeTruthy();
  });

  it.each([
    ['service_down', 'Scoring is not working right now.', true],
    ['rate_limited', 'You have used all your recording time for today.', true],
    ['offline', 'Could not send. Check your connection', false],
  ])('chấm lỗi %s: báo rõ, không tính lượt; Move on ngay khi không thể đọc tiếp', async (code, text, exit) => {
    const keep = queue<KeepResponse>([{ item: 0, label: 'notChecked', finish: null }]);
    setup(task, { read: queue<ReadResponse>([apiError(code)]), keep }, { recorder: mic().recorder });
    await readAloud();
    expect(await screen.findByText(new RegExp(text))).toBeTruthy();
    expect(screen.queryByText('1/3')).toBeNull();
    if (!exit) return noButton(/Move on/);
    fireEvent.click(button(/Move on/));
    await heading('Sentence 2');
    expect(keep).toHaveBeenCalledWith(0, true);
    fireEvent.click(button('1, kept'));
    expect(screen.getByText('Not checked')).toBeTruthy();
  });

  it('micro bị chặn: báo và cho Move on; bỏ qua lỗi mạng thì ở lại đơn vị', async () => {
    setup(task, { keep: queue<KeepResponse>([new Error('x')]) }, { recorder: mic(new RecorderError('blocked')).recorder });
    fireEvent.click(button('Record'));
    expect(await screen.findByText(/The microphone is blocked/)).toBeTruthy();
    fireEvent.click(button(/Move on/));
    expect(await screen.findByText(/Could not send/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Sentence 1' })).toBeTruthy();
  });

  it('thu tối đa 30 giây rồi tự gửi; thu quá ngắn là không nghe thấy; bị ngắt thì đọc lại', async () => {
    const m = mic();
    const read = queue([failed(0, 50, 2)]);
    setup(task, { read }, { recorder: m.recorder });
    fireEvent.click(button('Record'));
    await screen.findByRole('button', { name: 'Stop' });
    act(() => m.opts()?.onEnd('stopped'));
    expect(screen.getByText(/Recording stopped/)).toBeTruthy();
    noButton(/Move on/);
    vi.mocked(m.recorder.stop).mockResolvedValueOnce({ wav: m.wav, durationMs: 100 });
    await readAloud();
    expect(await screen.findByText(/I could not hear you\. Tap the mic and read again/)).toBeTruthy();
    expect(read).not.toHaveBeenCalled();
    fireEvent.click(button('Record'));
    await screen.findByRole('button', { name: 'Stop' });
    act(() => m.opts()?.onEnd('limit'));
    await screen.findByText('hint 1');
  });

  it('đang chấm mà xem lại câu khác: kết quả vẫn được tính; bấm mic thì tắt bài nghe mẫu', async () => {
    const clock = manualClock();
    let answer!: (r: ReadResponse) => void;
    const read = vi.fn().mockResolvedValueOnce(passed(0, 80)).mockReturnValueOnce(new Promise((r) => (answer = r)));
    setup(task, { read }, { recorder: simulatedRecorder(clock, 100), clock });
    const tick = (ms: number) => act(async () => clock.advance(ms));
    fireEvent.click(button('Play'));
    await tick(500);
    expect(button('Stop')).toBeTruthy();
    fireEvent.click(button('Record'));
    expect(button('Play')).toBeTruthy();
    fireEvent.click(button('Stop'));
    await tick(100);
    await heading('Sentence 2');
    // Bộ ghi âm giả lập không có tiếng: gửi bản thu im lặng để vẫn chấm giả lập được.
    expect(read.mock.calls[0]?.[1]).toBeInstanceOf(Blob);
    fireEvent.click(button('Record'));
    fireEvent.click(button('Stop'));
    await tick(100);
    expect(screen.getByText('Scoring…')).toBeTruthy();
    fireEvent.click(button('1 80, correct'));
    await act(async () => answer(failed(1, 61, 2)));
    fireEvent.click(button('2, now'));
    expect(screen.getByText('hint 1')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Score 61/100' })).toBeTruthy();
    expect(button('Record').disabled).toBe(false);
  });

  it('8 từ xếp hai hàng để ô đủ chỗ cho điểm; bài không có audio mẫu thì không có card nghe; chưa chấm được gì thì ghi Not checked', async () => {
    const words = { ...task, body: { unitName: 'Word', focusLabel: 'x', units: Array.from({ length: 8 }, () => ({})) } } as PublicTask;
    const f: Finish = { ...scale, items: [], average: undefined, simulated: undefined };
    setup(words, { keep: queue<KeepResponse>([{ item: 0, label: 'notChecked', finish: f }]) }, { recorder: mic(new RecorderError('noMic')).recorder });
    expect(document.querySelector<HTMLElement>('.g-strip')?.style.gridTemplateColumns).toContain('repeat(4');
    expect(screen.queryByTestId('model-card')).toBeNull();
    fireEvent.click(button('Record'));
    fireEvent.click(await screen.findByRole('button', { name: /Move on/ }));
    await screen.findByText('60125 complete ✓');
    expect(screen.getByText('Not checked')).toBeTruthy();
  });
});

const good = (item: number, over: Partial<UnitResponse> = {}): UnitResponse => ({ ok: true, item, label: 'first', step: null, finish: null, ...over });
const bad = (item: number, tryNo: number, over: Partial<UnitResponse> = {}): UnitResponse => ({ ok: false, item, label: null, step: step(item, tryNo, tryNo >= 4), finish: null, ...over });
const field = () => screen.getByRole<HTMLInputElement>('textbox');
const answer = (value: string) => {
  fireEvent.change(field(), { target: { value } });
  fireEvent.click(button('Submit'));
};
const talk = () => [...document.querySelectorAll('.t-talk .g-msg')].map((m) => [m.classList.contains('g-msg--me') ? 'me' : 'coach', m.querySelector('.g-bubble')?.textContent]);

describe('60145 trả lời Coach', () => {
  const task = {
    ...base,
    code: '60145',
    form: 'open.dialog',
    body: { how: 'The Coach asks about Nam.', questions: [{ q: "What's his name?", field: 'Name' }, { q: 'What class is he in?', field: 'Class' }] },
  } as PublicTask;
  const finish: Finish = {
    kind: 'scored',
    items: [
      { n: 1, answer: 'His name is Nam.', tries: 1, label: 'first', prompt: "What's his name?" },
      { n: 2, answer: 'no idea', tries: 3, label: 'practise', prompt: 'What class is he in?', example: 'He is in class 6A.' },
    ],
    firstCount: 1,
    total: 2,
    next: null,
    unitDone: true,
  };
  function voice(ready = true) {
    let end: (() => void) | undefined;
    const v = { ready: () => ready, subscribe: () => () => undefined, speak: vi.fn((_: string, e: () => void) => void (end = e)), stop: vi.fn(() => end?.()) } satisfies Voice;
    return v;
  }

  it('câu hỏi nằm trong card kèm nút nghe; đạt thì hiện cặp Coach/You phía trên; sai thì You said và hướng dẫn trong card', async () => {
    const v = voice();
    const unit = queue([good(0), bad(1, 2, { note: 'short' }), bad(1, 3), bad(1, 4)]);
    const keep = queue<KeepResponse>([{ item: 1, label: 'practise', example: 'He is in class 6A.', finish }]);
    setup(task, { unit, keep }, { voice: v });
    expect(await heading('Your answer 1')).toBeTruthy();
    expect(screen.getByText('The Coach asks about Nam.')).toBeTruthy();
    fireEvent.click(button('Listen'));
    expect(v.speak).toHaveBeenCalledWith("What's his name?", expect.any(Function));
    fireEvent.click(button('Stop'));
    expect(button('Listen')).toBeTruthy();
    answer('His name is Nam.');
    await heading('Your answer 2');
    expect(talk()).toEqual([['coach', "What's his name?"], ['me', 'His name is Nam.']]);
    expect(screen.queryByText('The Coach asks about Nam.')).toBeNull();

    answer('6A');
    await screen.findByText('Use a full sentence.');
    expect(field().value).toBe('');
    expect(document.querySelector('.g-quote')?.textContent).toBe('You said6A');
    expect(screen.getByText('What class is he in?')).toBeTruthy();
    expect(document.querySelector('.t-unit')?.textContent).toContain('Look at Class on the card in your book.');
    expect(talk()).toHaveLength(2);
    // Xem lại câu 1: cặp hội thoại vạch dọc, không phải bong bóng.
    fireEvent.click(button('1, correct'));
    expect([...document.querySelectorAll('.g-side')].map((x) => x.textContent)).toEqual(["CoachWhat's his name?", 'YouHis name is Nam.']);
    fireEvent.click(button('2, now'));

    answer('I think so maybe');
    await screen.findByText('Not yet.');
    noButton(/Move on/);
    answer('no idea at all');
    fireEvent.click(await screen.findByRole('button', { name: 'Move on · practise later' }));
    await screen.findByText('60145 complete ✓');
    expect(keep).toHaveBeenCalledWith(1, false);
    expect(talk().slice(2)).toEqual([['coach', 'What class is he in?'], ['me', 'Example answerHe is in class 6A.']]);
    expect(document.querySelectorAll('.g-bubble--example')).toHaveLength(1);
    expect(screen.getByText('1 of 2 on the first try')).toBeTruthy();
    fireEvent.click(button('See details'));
    expect(document.querySelector('.t-details__example')?.textContent).toBe('Example: He is in class 6A.');
    fireEvent.click(button('2, kept'));
    expect(document.querySelector('.g-side--example')?.textContent).toBe('Example answerHe is in class 6A.');
  });

  it('máy không có giọng đọc dùng được thì không có nút nghe; bắt đầu thu thì tắt giọng đọc', async () => {
    const quiet = setup(task, {}, { voice: voice(false) });
    noButton('Listen');
    quiet.view.unmount();
    const v = voice();
    setup(task, {}, { voice: v, recorder: simulatedRecorder(manualClock()), params: { modes: ['speak', 'type'], defaultMode: 'speak' } });
    fireEvent.click(button('Listen'));
    fireEvent.click(button('Record'));
    expect(v.stop).toHaveBeenCalled();
    expect(button('Listen')).toBeTruthy();
  });

  it('lỗi mạng: giữ câu trong ô, chưa có khối You said', async () => {
    setup(task, { unit: queue<UnitResponse>([new Error('x')]) });
    answer('His name is Nam.');
    await screen.findByText(/Could not send/);
    expect(field().value).toBe('His name is Nam.');
    expect(document.querySelector('.g-quote')).toBeNull();
  });
});

describe('60146 hỏi Coach', () => {
  const task = { ...base, code: '60146', form: 'open.ask', body: { fields: [{ field: 'Name' }, { field: 'Class' }] } } as PublicTask;
  const finish: Finish = { kind: 'scored', items: [{ n: 1, answer: "What's her name?", tries: 1, label: 'first', reply: 'Her name is Mai.' }], firstCount: 2, total: 2, next: null, unitDone: true };
  it('hỏi đạt thì Coach trả lời, ghi vào sách rồi Next question; câu cuối bấm Finish mới có card kết thúc', async () => {
    const unit = queue([bad(0, 2, { note: 'short' }), good(0, { label: 'second', reply: 'Her name is Mai.' }), good(1, { reply: 'She is in class 6B.', finish })]);
    const { c } = setup(task, { unit });
    expect(screen.getByText('Name').tagName).toBe('B');
    answer('Name?');
    await waitFor(() => expect(document.querySelector('.g-status')?.textContent).toBe('Ask your question in a full sentence.'));
    answer("What's her name?");
    fireEvent.click(await screen.findByRole('button', { name: 'Next question' }));
    expect(talk()).toEqual([['me', "What's her name?"], ['coach', 'Her name is Mai.']]);
    await heading('Question 2');
    fireEvent.click(button('1, correct after a hint'));
    expect([...document.querySelectorAll('.g-side')].map((x) => x.textContent)).toEqual(["YouWhat's her name?", 'CoachHer name is Mai.']);
    fireEvent.click(button('2, now'));
    answer('What class is she in?');
    const end = await screen.findByRole('button', { name: 'Finish' });
    expect(c.onDone).not.toHaveBeenCalled();
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(end);
    await screen.findByText('60146 complete ✓');
    expect(c.onDone).toHaveBeenCalledWith(finish);
    fireEvent.click(button('See details'));
    expect(screen.getByText('Coach: Her name is Mai.')).toBeTruthy();
  });
  it('Move on: câu hỏi mẫu màu vàng, Coach vẫn trả lời để học sinh ghi vào sách', async () => {
    const keep = queue<KeepResponse>([{ item: 0, label: 'practise', example: "What's her name?", reply: 'Her name is Mai.', finish: null }]);
    setup(task, { unit: queue([bad(0, 4)]), keep });
    answer('I do not know');
    fireEvent.click(await screen.findByRole('button', { name: /Move on/ }));
    await screen.findByRole('button', { name: 'Next question' });
    expect(talk()).toEqual([['me', "Example questionWhat's her name?"], ['coach', 'Her name is Mai.']]);
  });
});
