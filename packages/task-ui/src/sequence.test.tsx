// @vitest-environment happy-dom
// Khuôn Từng đơn vị (Spec 5.5, 6.2): từng câu một, sửa trong card, xem lại, Speak giả lập, nhớ cách nhập.
import { defaultText, formDef, formTextKeys, type Finish, type PublicTask, type UnitResponse } from '@gsec/content';
import { manualClock, simulatedRecorder } from '@gsec/ui';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { firstMode, modesOf, nextViewing, unitCells, type DoneUnit } from './sequence/model';
import { TaskView } from './TaskView';
import type { TaskApi, TaskCtx } from './types';

afterEach(cleanup);

const base = { title: 'x', intro: { heading: 'Task', body: 'Do it.' }, introVi: '' };
const task = { ...base, code: '60133', form: 'short.sentence', body: { unit: 'Sentence', items: [{}, {}, {}] } } as PublicTask;
const texts = Object.fromEntries(formTextKeys(formDef('short.sentence').textGroups).map((k) => [k, defaultText(k) ?? '']));
const finish: Finish = { kind: 'scored', items: [], firstCount: 2, total: 3, next: null, unitDone: true };

const good = (item: number, over: Partial<UnitResponse> = {}): UnitResponse => ({ ok: true, item, label: 'first', step: null, finish: null, ...over });
const bad = (item: number, tryNo: number, over: { hint?: string; vi?: string } = {}): UnitResponse => ({
  ok: false,
  item,
  label: null,
  step: { item, n: item + 1, tryNo, hint: over.hint ?? `hint ${tryNo - 1}`, vi: over.vi ?? null },
  finish: null,
});

function setup(replies: UnitResponse[], over: Partial<TaskCtx> = {}, t: PublicTask = task) {
  const unit = vi.fn();
  replies.forEach((r) => unit.mockResolvedValueOnce(r));
  const c: TaskCtx = {
    texts,
    params: { stepMs: 0, nudgeMs: 2600, modes: ['speak', 'type'], defaultMode: 'type' },
    api: { first: vi.fn(), repair: vi.fn(), save: vi.fn(), unit } as TaskApi,
    recorder: simulatedRecorder(),
    onDone: vi.fn(),
    onReset: vi.fn(),
    ...over,
  };
  render(<TaskView task={t} ctx={c} />);
  return { c, unit };
}
const button = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name });
const field = (name = /^Sentence/) => screen.getByRole<HTMLInputElement>('textbox', { name });
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const answer = (value: string) => {
  type(value);
  fireEvent.click(button('Submit'));
};

describe('logic khuôn Từng đơn vị', () => {
  const done: DoneUnit[] = (['first', 'second', 'fourthPlus', 'practise'] as const).map((label) => ({ answer: 'x', label }));
  it('ô đã xong mang dấu theo nhãn lượt; ô đang làm; ô chưa tới lượt khóa', () => {
    const cells = unitCells(6, done, 4, 1);
    expect(cells.map((c) => c.mark)).toEqual(['ok', 'fixed', 'late', 'kept', 'current', 'pending']);
    expect(cells.map((c) => c.locked ?? false)).toEqual([false, false, false, false, false, true]);
    expect(cells[1]?.pressed).toBe(true);
  });
  it('bấm ô: xem lại, bấm lại hoặc bấm ô đang làm thì quay về', () => {
    expect(nextViewing(done, null, 1)).toBe(1);
    expect(nextViewing(done, 1, 0)).toBe(0);
    expect(nextViewing(done, 1, 1)).toBeNull();
    expect(nextViewing(done, 1, 4)).toBeNull();
  });
  it('cách nhập: bài thắng Task Form; không có bộ ghi âm thì chỉ gõ; nhớ lần chọn gần nhất nếu còn dùng được', () => {
    expect(modesOf({}, { modes: ['speak', 'type'] }, true)).toEqual(['speak', 'type']);
    expect(modesOf({ modes: ['speak'] }, { modes: ['speak', 'type'] }, true)).toEqual(['speak']);
    expect(modesOf({}, { modes: ['speak', 'type'] }, false)).toEqual(['type']);
    expect(modesOf({}, {}, true)).toEqual(['type']);
    expect(firstMode(['speak', 'type'], null, undefined, 'type')).toBe('type');
    expect(firstMode(['speak'], 'type')).toBe('speak');
  });
});

describe('Type', () => {
  it('đúng thì sang câu kế; sai thì sửa ngay trong card, chữ vừa gõ còn để sửa; xong thì card ở lại và có card kết thúc', async () => {
    const { c, unit } = setup([good(0), bad(1, 2), bad(1, 3, { vi: 'gợi ý' }), bad(1, 4), good(1, { label: 'fourthPlus' }), good(2, { finish })]);
    expect(screen.getByRole('heading', { name: 'Sentence 1' })).toBeTruthy();
    expect(screen.getByText('1/3')).toBeTruthy();
    answer(' I study. ');
    await screen.findByRole('heading', { name: 'Sentence 2' });
    expect(unit).toHaveBeenCalledWith(0, 'I study.', 'type');
    expect(field().value).toBe('');

    answer('wrong');
    await screen.findByText('hint 1');
    expect(screen.getByText('Not yet.')).toBeTruthy();
    expect(screen.getAllByTestId('unit-card')).toHaveLength(1);
    expect(field().value).toBe('wrong');
    expect(screen.queryByText('Type your sentence from your book.')).toBeNull();
    fireEvent.keyDown(field(), { key: 'Enter' });
    fireEvent.click(await screen.findByRole('button', { name: 'Tiếng Việt' }));
    expect(screen.getByText('gợi ý')).toBeTruthy();
    expect(screen.queryByText('Open your book and read this part again.')).toBeNull();
    fireEvent.click(button('Submit'));
    await screen.findByText('Open your book and read this part again.');
    answer('right');
    await screen.findByRole('heading', { name: 'Sentence 3' });

    answer('last');
    await screen.findByText('60133 complete ✓');
    expect(c.onDone).toHaveBeenCalledWith(finish);
    expect(screen.getByText('Tap a number to look back at your answers.')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(button('3, correct'));
    expect(screen.getByText('last')).toBeTruthy();
    expect(screen.getByText('1st try ✓')).toBeTruthy();
    fireEvent.click(button('2, correct after many tries'));
    expect(screen.getByText('right')).toBeTruthy();
    fireEvent.click(button('2, correct after many tries'));
    expect(screen.getByRole('heading', { name: 'Your answers' })).toBeTruthy();
  });

  it('ô trống thì nhắc trên Submit, không gửi; câu chưa tới lượt không bấm được', () => {
    const { unit } = setup([]);
    fireEvent.click(button('Submit'));
    expect(button('Type the sentence')).toBeTruthy();
    expect(field().className).toContain('missing');
    expect(button('2, not done yet').disabled).toBe(true);
    type('x');
    expect(button('Submit')).toBeTruthy();
    expect(unit).not.toHaveBeenCalled();
  });

  it('đang sửa mà xem lại câu trước rồi quay về: bước sửa và chữ gõ dở còn nguyên', async () => {
    setup([good(0), bad(1, 2)]);
    answer('first one');
    await screen.findByRole('heading', { name: 'Sentence 2' });
    answer('wrong');
    await screen.findByText('hint 1');
    type('half');
    fireEvent.click(button('1, correct'));
    expect(screen.getByRole('heading', { name: 'Sentence 1' })).toBeTruthy();
    expect(screen.getByText('first one')).toBeTruthy();
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(button('2, now'));
    expect(field().value).toBe('half');
    expect(screen.getByText('hint 1')).toBeTruthy();
  });

  it('lỗi mạng thì báo ở dòng trạng thái, giữ câu và gửi lại được', async () => {
    const { unit } = setup([]);
    unit.mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(good(0));
    answer('mine');
    await screen.findByText(texts['common.sendFailConn'] as string);
    expect(field().value).toBe('mine');
    fireEvent.click(button('Submit'));
    await screen.findByRole('heading', { name: 'Sentence 2' });
  });

  it('đang chờ chấm thì không gửi hai lần', async () => {
    const { unit } = setup([good(0)], { params: { stepMs: 50, defaultMode: 'type' } });
    answer('mine');
    fireEvent.keyDown(field(), { key: 'Enter' });
    type('other');
    expect(field().value).toBe('mine');
    await screen.findByText('✓ Correct');
    fireEvent.keyDown(field(), { key: 'Enter' });
    await screen.findByRole('heading', { name: 'Sentence 2' });
    expect(unit).toHaveBeenCalledTimes(1);
  });
});

describe('Speak giả lập', () => {
  const speak = (replies: UnitResponse[]) => {
    const clock = manualClock();
    const r = setup(replies, { clock, recorder: simulatedRecorder(clock, 800), params: { stepMs: 0, modes: ['speak', 'type'], defaultMode: 'speak' } });
    const tick = (ms: number) => act(async () => clock.advance(ms));
    const record = async () => {
      fireEvent.click(button('Record'));
      await tick(1000);
      fireEvent.click(button('Stop'));
      await tick(800);
    };
    return { ...r, tick, record };
  };
  const said = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'You said' });

  it('mic → đếm giây → Converting → You said trống → chỉ chấm khi bấm That’s right; sai thì câu còn trong ô, thu lại được', async () => {
    const { unit, tick, record } = speak([bad(0, 2), good(0, { label: 'second' })]);
    expect(screen.getByText('Tap to record')).toBeTruthy();
    fireEvent.click(button('Record'));
    await tick(3000);
    expect(screen.getByText('3 sec · tap to stop')).toBeTruthy();
    fireEvent.click(button('Stop'));
    expect(screen.getByText('Converting…')).toBeTruthy();
    expect(button('Record').disabled).toBe(true);
    await tick(800);
    expect(said().value).toBe('');
    expect(screen.getByText(/type what you said/)).toBeTruthy();
    expect(button("✓ That's right").disabled).toBe(true);
    fireEvent.change(said(), { target: { value: 'I usually ' } });
    expect(unit).not.toHaveBeenCalled();
    fireEvent.click(button("✓ That's right"));
    await screen.findByText('hint 1');
    expect(unit).toHaveBeenCalledWith(0, 'I usually', 'speak');
    expect(said().value).toBe('I usually ');
    fireEvent.click(button('Again'));
    await tick(1000);
    fireEvent.click(button('Stop'));
    await tick(800);
    expect(said().value).toBe('');
    fireEvent.change(said(), { target: { value: 'right' } });
    fireEvent.click(button("✓ That's right"));
    await screen.findByRole('heading', { name: 'Sentence 2' });
    expect(screen.getByText('Tap to record')).toBeTruthy();
    await record();
    expect(said().value).toBe('');
  });

  it('đổi sang Type khi đang thu thì bỏ lần thu; đổi cách nhập ở bước sửa không mất bước sửa, chữ hai bên giữ riêng', async () => {
    const { tick, record } = speak([bad(0, 2)]);
    fireEvent.click(button('Record'));
    fireEvent.click(button('Type'));
    fireEvent.click(button('Speak'));
    expect(screen.getByText('Tap to record')).toBeTruthy();
    fireEvent.click(button('Record'));
    fireEvent.click(button('Stop'));
    fireEvent.click(button('Type'));
    await tick(2000);
    fireEvent.click(button('Speak'));
    expect(screen.getByText('Tap to record')).toBeTruthy();

    await record();
    fireEvent.change(said(), { target: { value: 'spoken' } });
    fireEvent.click(button("✓ That's right"));
    await screen.findByText('hint 1');
    fireEvent.click(button('Type'));
    expect(screen.getByText('hint 1')).toBeTruthy();
    type('typed');
    fireEvent.click(button('Speak'));
    expect(said().value).toBe('spoken');
    fireEvent.click(button('Type'));
    expect(field().value).toBe('typed');
  });

  it('xem lại câu trước khi đang thu thì bỏ lần thu', async () => {
    const { record } = speak([good(0)]);
    await record();
    fireEvent.change(said(), { target: { value: 'one' } });
    fireEvent.click(button("✓ That's right"));
    await screen.findByRole('heading', { name: 'Sentence 2' });
    fireEvent.click(button('Record'));
    fireEvent.click(button('1, correct'));
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
    fireEvent.click(button('1, correct'));
    expect(screen.getByText('Tap to record')).toBeTruthy();
  });
});

describe('nhớ cách nhập', () => {
  it('ghi theo dạng bài, lần sau mở đúng cách đó; không có bộ ghi âm thì không hiện nút chuyển', async () => {
    const store = new Map<string, string>();
    const prefs = { get: (k: string) => store.get(k) ?? null, set: (k: string, v: string) => void store.set(k, v) };
    const params = { modes: ['speak', 'type'], defaultMode: 'speak' };
    setup([], { prefs, params });
    fireEvent.click(button('Type'));
    expect([...store]).toEqual([['mode.short.sentence', 'type']]);
    cleanup();
    setup([], { prefs, params });
    await waitFor(() => expect(field()).toBeTruthy());
    cleanup();
    const { recorder: _none, ...rest } = setup([]).c;
    cleanup();
    render(<TaskView task={task} ctx={{ ...rest, params }} />);
    expect(screen.queryByRole('button', { name: 'Speak' })).toBeNull();
    expect(field()).toBeTruthy();
  });
});
