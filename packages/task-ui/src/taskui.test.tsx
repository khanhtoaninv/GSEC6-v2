// @vitest-environment happy-dom
import { FORM_TEXTS, type Finish, type FormId, type PublicTask, type RepairStep } from '@gsec/content';
import { manualClock } from '@gsec/ui';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { finishLine } from './common/FinishCard';
import { MODULES, isSupported, moduleFor } from './registry';
import { TaskView } from './TaskView';
import type { TaskApi, TaskCtx } from './types';
import { doneValue, missingOf, nextEmpty, optionColumns, putChoice, repairCells, repairRows, stripColumns, viewOf, workCells, workOptions } from './choose/model';

afterEach(cleanup);

const texts = Object.fromEntries(Object.entries(FORM_TEXTS).map(([k, v]) => [k, v[0]]));
const base = { title: 'School things', intro: { heading: 'Task 3', body: 'Do it.' }, introVi: '' };
const matrix = { ...base, code: '60113', form: 'choose.matrix', body: { labels: ['a', 'b', 'c'], items: [{}, {}, {}] } } as PublicTask;
const bank = { ...base, code: '60121', form: 'choose.bank', body: { bank: ['play', 'do'], reuse: 1, items: [{}, {}] } } as PublicTask;
const listening = {
  ...base,
  code: '60123',
  form: 'choose.matrix',
  body: { labels: ['a', 'b'], display: 'box', items: [{}, {}], audio: { segments: [{ label: '1', start: 0, end: 2 }] } },
} as PublicTask;

const step = (item: number, tryNo = 2, locked: string[] = []): RepairStep => ({ item, n: item + 1, tryNo, order: 1, count: 1, hint: `hint ${item}`, vi: tryNo >= 3 ? 'gợi ý' : null, locked });
const finish = (over: Partial<Finish> = {}): Finish => ({
  kind: 'scored',
  items: [{ n: 1, answer: 'a', tries: 1, label: 'first', key: 'a', fullLine: 'I use a ruler.' }],
  firstCount: 1,
  total: 1,
  next: { code: '60114', title: 'x' },
  unitDone: false,
  ...over,
});

function ctx(api: Partial<TaskApi>, over: Partial<TaskCtx> = {}): TaskCtx {
  return {
    texts,
    params: { stepMs: 0, nudgeMs: 2600 },
    api: { first: vi.fn(), repair: vi.fn(), save: vi.fn(), ...api } as TaskApi,
    onDone: vi.fn(),
    onReset: vi.fn(),
    onActivity: vi.fn(),
    ...over,
  };
}

describe('danh mục module', () => {
  it('cả 14 dạng có module; dạng mới hơn bản App thì không (App báo chat.later)', () => {
    expect(Object.keys(MODULES).sort()).toEqual(['choose.bank', 'choose.matrix', 'choose.noKey', 'open.ask', 'open.dialog', 'open.form', 'open.para', 'open.talk', 'open.write', 'order.label', 'order.pieces', 'repeat', 'short.blanks', 'short.sentence']);
    expect(isSupported('choose.bank')).toBe(true);
    expect(isSupported('open.future' as FormId)).toBe(false);
    expect(moduleFor('open.future' as FormId)).toBeNull();
    const { container } = render(<TaskView task={{ ...matrix, form: 'open.future' } as unknown as PublicTask} ctx={ctx({})} />);
    expect(container.innerHTML).toBe('');
  });
});

describe('logic Chọn phía App', () => {
  const mv = viewOf(matrix as never, {});
  const bv = viewOf(bank as never, { display: 'table' });
  it('cách hiện: ma trận mặc định bảng; tham số Task Form đổi được; dữ liệu bài thắng', () => {
    expect(mv.display).toBe('table');
    expect(bv.display).toBe('table');
    expect(viewOf(bank as never, {}).display).toBe('box');
    expect(viewOf(listening as never, { display: 'table' }).display).toBe('box');
  });
  it('số cột: chữ dài 2, chia hết cho 4 thì 4, còn lại 3', () => {
    expect(stripColumns({ ...mv, n: 8 })).toBe(4);
    expect(stripColumns(mv)).toBe(3);
    expect(stripColumns({ ...mv, choices: ['a pencil case'] })).toBe(2);
    expect(optionColumns(mv)).toBe(3);
    expect(optionColumns(viewOf(bank as never, {}))).toBe(3);
  });
  it('ngân hàng: chữ đã dùng đủ ở ô khác nền xám, không khóa', () => {
    const v = viewOf({ ...bank, body: { ...bank.body, reuse: 2 } } as never, {});
    const o = workOptions(v, ['play', 'play'], 0);
    expect(o[0]).toMatchObject({ used: false, selected: true, sub: '×1' });
    expect(workOptions(v, ['play', 'play', null], 2)[0]).toMatchObject({ used: true, sub: '×0' });
    expect(workOptions(v, ['play', 'play', null], 2)[0]?.locked).toBeFalsy();
    expect(workOptions(mv, ['a', null, null], 1)[0]?.used).toBe(false);
  });
  it('đặt chữ: hết số lần thì chuyển từ ô số lớn nhất; còn lần dùng hoặc ma trận thì giữ các ô khác', () => {
    const one = viewOf(bank as never, {});
    const two = { ...one, reuse: 2 };
    expect(putChoice(one, ['play', 'do'], 0, 'do')).toEqual(['do', null]);
    expect(putChoice(one, ['play', 'do'], 0, 'play')).toEqual(['play', 'do']);
    expect(putChoice(two, ['play', null, 'do'], 1, 'play')).toEqual(['play', 'play', 'do']);
    expect(putChoice(two, ['play', 'play', 'do'], 2, 'play')).toEqual(['play', null, 'play']);
    expect(putChoice(two, ['play', 'do', 'play'], 2, 'play')).toEqual(['play', 'do', 'play']);
    expect(putChoice(mv, ['a', 'a', 'b'], 2, 'a')).toEqual(['a', 'a', 'a']);
  });
  it('ô trống, ô kế tiếp, ô của các dải', () => {
    expect(missingOf(['a', null, null])).toEqual([1, 2]);
    expect(nextEmpty(['a', null, 'c'], 0)).toBe(1);
    expect(nextEmpty(['a', 'b'], 1)).toBe(1);
    expect(workCells(['a', null, null], 1, [2]).map((c) => c.mark)).toEqual(['filled', 'current', 'missing']);
    const results = [
      { n: 1, answer: 'a', ok: true },
      { n: 2, answer: 'a', ok: false },
      { n: 3, answer: 'a', ok: false },
    ];
    expect(doneValue(results, { 2: 'c' }, 2)).toBe('c');
    expect(repairCells(results, {}, step(1)).map((c) => c.mark)).toEqual(['done', 'current', 'pending']);
    expect(repairRows(results, {}, step(1, 2, ['a'])).map((r) => r.state)).toEqual(['done', 'active', 'waiting']);
  });
});

describe('khuôn Cả bài · ma trận', () => {
  it('chưa đủ câu thì nhắc trên Submit, không gửi', () => {
    const c = ctx({});
    render(<TaskView task={matrix} ctx={c} />);
    fireEvent.click(screen.getByRole('button', { name: '1 a' }));
    expect(screen.getByText('1/3 answered')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('button', { name: 'Answer all 3 items first' })).toBeTruthy();
    expect(c.api.first).not.toHaveBeenCalled();
  });

  it('đúng hết: First try rồi card kết thúc; See details có nhãn lượt; Reset gọi App', async () => {
    const c = ctx({ first: vi.fn().mockResolvedValue({ results: [1, 2, 3].map((n) => ({ n, answer: 'a', ok: true })), step: null, finish: finish({ firstCount: 3, total: 3 }) }) });
    render(<TaskView task={matrix} ctx={c} />);
    for (const n of [1, 2, 3]) fireEvent.click(screen.getByRole('button', { name: `${n} a` }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText('60113 complete ✓');
    expect(c.api.first).toHaveBeenCalledWith(['a', 'a', 'a']);
    expect(screen.getByText('Perfect — first try!')).toBeTruthy();
    expect(screen.getByText('3/3 correct')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'See details' }));
    expect(screen.getByText('1st try ✓')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(c.onReset).toHaveBeenCalled();
    expect(c.onDone).toHaveBeenCalled();
  });

  it('có câu sai: Coach nhắc sửa; chạm là nộp; sai thì Not yet và gợi ý mới; đúng thì sang câu kế, rồi kết thúc', async () => {
    const repair = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, item: 1, step: step(1, 3, ['a', 'c']), finish: null })
      .mockResolvedValueOnce({ ok: true, item: 1, step: step(2), finish: null })
      .mockResolvedValueOnce({ ok: true, item: 2, step: null, finish: finish({ firstCount: 1, total: 3 }) });
    const c = ctx({
      first: vi.fn().mockResolvedValue({
        results: [
          { n: 1, answer: 'a', ok: true },
          { n: 2, answer: 'a', ok: false },
          { n: 3, answer: 'a', ok: false },
        ],
        step: { ...step(1, 2, ['a']), count: 2 },
        finish: null,
      }),
      repair,
    });
    render(<TaskView task={matrix} ctx={c} />);
    for (const n of [1, 2, 3]) fireEvent.click(screen.getByRole('button', { name: `${n} a` }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText("Nice try! Let's fix the marked ones.");
    expect(screen.getByText('Item 2 · 1 of 2')).toBeTruthy();
    expect(screen.getByText('hint 1')).toBeTruthy();
    expect((screen.getByRole('button', { name: '2 a' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '2 c' }));
    await screen.findByText('Not yet.');
    expect(screen.getByRole('button', { name: 'Tiếng Việt' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '2 b' }));
    await screen.findAllByText('Item 3');
    fireEvent.click(screen.getByRole('button', { name: '3 b' }));
    await screen.findByText('60113 complete ✓');
    expect(screen.queryByTestId('try-again-card')).toBeNull();
    expect(screen.getByText('1 of 3 on the first try')).toBeTruthy();
  });

  it('gửi lỗi mạng thì báo trên card, giữ câu trả lời', async () => {
    const c = ctx({ first: vi.fn().mockRejectedValue(new Error('x')) });
    render(<TaskView task={matrix} ctx={c} />);
    for (const n of [1, 2, 3]) fireEvent.click(screen.getByRole('button', { name: `${n} b` }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText(texts['common.sendAnswersFail'] as string);
    expect(screen.getByRole('button', { name: '1 b' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('lỗi mạng ở bước sửa thì báo ở dòng trạng thái', async () => {
    const c = ctx({
      first: vi.fn().mockResolvedValue({ results: [1, 2, 3].map((n) => ({ n, answer: 'a', ok: n === 1 })), step: step(1), finish: null }),
      repair: vi.fn().mockRejectedValue(new Error('x')),
    });
    render(<TaskView task={matrix} ctx={c} />);
    for (const n of [1, 2, 3]) fireEvent.click(screen.getByRole('button', { name: `${n} a` }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByTestId('try-again-card');
    fireEvent.click(screen.getByRole('button', { name: '2 b' }));
    await screen.findByText(texts['common.sendFailConn'] as string);
  });
});

describe('khuôn Cả bài · ngân hàng (hộp)', () => {
  it('chạm chữ điền ô đang chọn rồi sang ô trống kế; đủ ô rồi vẫn hoán đổi được', async () => {
    const c = ctx({
      first: vi.fn().mockResolvedValue({ results: [{ n: 1, answer: 'play', ok: false }, { n: 2, answer: 'do', ok: false }], step: step(0, 2, ['play']), finish: null }),
      repair: vi.fn().mockResolvedValue({ ok: true, item: 0, step: null, finish: finish() }),
    });
    render(<TaskView task={bank} ctx={c} />);
    fireEvent.click(screen.getByRole('button', { name: 'do' }));
    fireEvent.click(screen.getByRole('button', { name: 'play' }));
    // Đã đủ ô: chọn lại ô 1 rồi lấy chữ của ô 2; ô 2 trống và được chọn, còn thiếu nên chưa nộp được.
    fireEvent.click(screen.getByRole('button', { name: '1 do, answered' }));
    fireEvent.click(screen.getByRole('button', { name: 'play' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(c.api.first).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'do' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByTestId('try-again-card');
    expect(c.api.first).toHaveBeenCalledWith(['play', 'do']);
    expect((screen.getByRole('button', { name: 'play' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'do' }));
    await screen.findByText('60121 complete ✓');
  });
});

describe('bài nghe tổng', () => {
  it('bảng đáp án chỉ hiện sau khi nghe hết lượt 1; card Listen đi theo bước sửa; Script ở cuối', async () => {
    const clock = manualClock();
    const c = ctx(
      {
        first: vi.fn().mockResolvedValue({ results: [{ n: 1, answer: 'a', ok: false }, { n: 2, answer: 'a', ok: true }], step: step(0, 2, ['a']), finish: null }),
        repair: vi.fn().mockResolvedValue({ ok: true, item: 0, step: null, finish: finish({ script: [{ label: '1', start: 0, end: 2, text: 'Hello Mai' }] }) }),
      },
      { clock },
    );
    render(<TaskView task={listening} ctx={c} />);
    expect(screen.queryByTestId('work-card')).toBeNull();
    expect(screen.getByText('Simulated audio')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByText(texts['listen.listening'] as string)).toBeTruthy();
    act(() => clock.advance(1000));
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(screen.getByText(texts['listen.stopped'] as string)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    act(() => clock.advance(2500));
    await screen.findByTestId('work-card');
    fireEvent.click(screen.getByRole('button', { name: 'a' }));
    fireEvent.click(screen.getByRole('button', { name: 'a' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByTestId('try-again-card');
    expect(screen.getByTestId('listen-card')).toBeTruthy();
    expect(screen.getByText(/play the audio again/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'b' }));
    await screen.findByText('60123 complete ✓');
    expect(screen.queryByTestId('listen-card')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Script' }));
    expect(screen.getByRole('button', { name: 'Mai' })).toBeTruthy();
  });
});

describe('Chọn không khóa', () => {
  const nokey = { ...base, code: '60186', form: 'choose.noKey', body: { options: ['Help a classmate.', 'Keep my desk tidy.'], allowOther: true } } as PublicTask;
  it('chọn một ý rồi Save → Saved!', async () => {
    const c = ctx({ save: vi.fn().mockResolvedValue(finish({ kind: 'saved', items: [], firstCount: 0, total: 0, choice: 'Help a classmate.' })) });
    render(<TaskView task={nokey} ctx={c} />);
    expect((screen.getByRole('button', { name: 'Save my choice' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Help a classmate.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save my choice' }));
    await screen.findByText('Saved!');
    expect(c.api.save).toHaveBeenCalledWith('Help a classmate.');
    expect(screen.getByText('Your choice is saved')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'See details' }));
    expect(screen.getByText('Help a classmate.')).toBeTruthy();
  });
  it('ý khác: phải viết chữ mới lưu được; lỗi mạng thì báo', async () => {
    const c = ctx({ save: vi.fn().mockRejectedValue(new Error('x')) });
    render(<TaskView task={nokey} ctx={c} />);
    fireEvent.click(screen.getByRole('button', { name: 'Other idea…' }));
    expect((screen.getByRole('button', { name: 'Save my choice' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByRole('textbox', { name: 'Write your idea' }), { target: { value: 'Smile' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save my choice' }));
    await waitFor(() => expect(c.api.save).toHaveBeenCalledWith('__other__', 'Smile'));
    await screen.findByText(texts['noKey.saveFail'] as string);
  });
});

describe('dòng kết thúc', () => {
  it('theo kiểu chấm', () => {
    expect(finishLine(finish({ firstCount: 2, total: 2 }), texts)).toBe('Perfect — first try!');
    expect(finishLine(finish({ firstCount: 1, total: 2 }), texts)).toBe('1 of 2 on the first try');
    expect(finishLine(finish({ kind: 'saved' }), texts)).toBe('Your choice is saved');
  });
});
