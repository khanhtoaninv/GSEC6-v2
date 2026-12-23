// @vitest-environment happy-dom
// Hai module Cả bài của GĐ2: Sắp xếp theo nhãn, Điền chỗ trống. Chữ lấy đúng nhóm chữ API gửi cho từng dạng.
import { defaultText as textOf, formDef, formTextKeys, type Finish, type FormId, type PublicTask, type RepairStep } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { labelOptions, nextPlace, putLabel, rangeOf, withFixed } from './order/model';
import { TaskView } from './TaskView';
import type { TaskApi, TaskCtx } from './types';

afterEach(cleanup);

const base = { title: 'x', intro: { heading: 'Task', body: 'Do it.' }, introVi: '' };
const two = { ...base, code: '60144', form: 'order.label', body: { groups: [{ name: 'Conversation A', labels: ['a', 'b', 'c'] }, { name: 'Conversation B', labels: ['a', 'b'] }] } } as PublicTask;
const para = { ...base, code: '60164', form: 'order.label', body: { groups: [{ labels: ['1', '2', '3'], fixedFirst: true, fixedLabel: '3' }] } } as PublicTask;
const blanks = { ...base, code: '60131', form: 'short.blanks', body: { items: [{ blanks: 1 }, { blanks: 2 }] } } as PublicTask;

const step = (over: Partial<RepairStep>): RepairStep => ({ item: 0, n: 1, tryNo: 2, order: 1, count: 1, hint: 'hint', vi: null, locked: [], ...over });
const finish = (over: Partial<Finish>): Finish => ({ kind: 'scored', items: [], firstCount: 1, total: 2, next: null, unitDone: true, ...over });
const ok = (n: number, answer: string, good = true) => ({ n, answer, ok: good });

function ctx(form: FormId, api: Partial<TaskApi>): TaskCtx {
  const texts = Object.fromEntries(formTextKeys(formDef(form).textGroups).map((k) => [k, defaultText(k)]));
  return { texts, params: { stepMs: 0, nudgeMs: 2600 }, api: { first: vi.fn(), repair: vi.fn(), save: vi.fn(), ...api } as TaskApi, onDone: vi.fn(), onReset: vi.fn() };
}
const defaultText = (k: string) => textOf(k) ?? '';
const click = (el: HTMLElement) => fireEvent.click(el);
const labelOf = (group: string, label: string) => within(screen.getByRole('group', { name: new RegExp(`^${group}`) })).getByRole('button', { name: label });

describe('logic Sắp xếp phía App', () => {
  const groups = [{ labels: ['a', 'b', 'c'] }, { labels: ['1', '2', '3'], fixedFirst: true, fixedLabel: '3' }];
  it('chỉ số phẳng theo dãy; câu cố định không tính', () => {
    expect(rangeOf(groups, 0)).toEqual([0, 1, 2]);
    expect(rangeOf(groups, 1)).toEqual([3, 4]);
  });
  it('nhãn đã dùng chuyển sang vị trí mới; dãy khác không ảnh hưởng', () => {
    expect(putLabel(['a', 'b', null, 'a'], [0, 1, 2], 1, 'a')).toEqual([null, 'a', null, 'a']);
    expect(nextPlace([null, 'a', null], [0, 1, 2], 1)).toBe(2);
    expect(nextPlace(['b', 'a', 'c'], [0, 1, 2], 1)).toBe(1);
  });
  it('ô cố định xám, khóa; hàng nhãn đứng yên', () => {
    const g = groups[1] as (typeof groups)[1];
    expect(withFixed(g, [])[0]).toMatchObject({ text: '3', mark: 'given', locked: true });
    expect(withFixed({ labels: ['a'], fixedFirst: true }, [])[0]?.text).toBeNull();
    expect(labelOptions(g, [null, null, null, '1', null], [3, 4], 4)).toEqual([
      { value: '1', label: '1', selected: false, used: true, locked: false },
      { value: '2', label: '2', selected: false, used: false, locked: false },
      { value: '3', label: '3', selected: false, used: false, locked: true },
    ]);
  });
});

describe('order.label', () => {
  it('hai dãy một Submit: nhắc khi thiếu, sửa "Conversation A · Place 1", card kết thúc theo dãy', async () => {
    const c = ctx('order.label', {
      first: vi.fn().mockResolvedValue({ results: [ok(1, 'b', false), ok(2, 'a', false), ok(3, 'c'), ok(1, 'a'), ok(2, 'b')], step: step({ count: 2, locked: ['b', 'c'] }), finish: null }),
      repair: vi
        .fn()
        .mockResolvedValueOnce({ ok: true, item: 0, step: step({ item: 1, n: 2, order: 2, count: 2, locked: ['a', 'c'] }), finish: null })
        .mockResolvedValueOnce({
          ok: true,
          item: 1,
          step: null,
          finish: finish({ firstCount: 3, total: 5, groups: [{ name: 'Conversation A', order: ['a', 'b', 'c'], lines: ['Hi.', 'Hello.', 'Bye.'], tries: 3, label: 'third' }, { name: 'Conversation B', order: ['a', 'b'], lines: ['One.', 'Two.'], tries: 1, label: 'first' }] }),
        }),
    });
    render(<TaskView task={two} ctx={c} />);
    expect(screen.getByText('0/5 answered')).toBeTruthy();
    click(labelOf('Conversation A', 'b'));
    expect(screen.getByText('1/5 answered')).toBeTruthy();
    click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('button', { name: 'Fill all places first' })).toBeTruthy();
    expect(c.api.first).not.toHaveBeenCalled();
    for (const l of ['a', 'c']) click(labelOf('Conversation A', l));
    for (const l of ['a', 'b']) click(labelOf('Conversation B', l));
    click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText("Almost! Let's fix the order.");
    expect(c.api.first).toHaveBeenCalledWith(['b', 'a', 'c', 'a', 'b']);
    expect(screen.getByText('3/5 correct')).toBeTruthy();
    expect(screen.getByText('Conversation A · Place 1 · 1 of 2')).toBeTruthy();
    const fix = within(screen.getByTestId('try-again-card'));
    expect((fix.getByRole('button', { name: 'c' }) as HTMLButtonElement).disabled).toBe(true);
    click(fix.getByRole('button', { name: 'a' }));
    await screen.findByText('Conversation A · Place 2 · 2 of 2');
    click(fix.getByRole('button', { name: 'b' }));
    await screen.findByText('60144 complete ✓');
    expect(screen.getByText('3 of 5 on the first try')).toBeTruthy();
    click(screen.getByRole('button', { name: 'See details' }));
    expect(screen.getByText('Order a – b – c')).toBeTruthy();
    expect(screen.getByText('Bye.')).toBeTruthy();
    expect(screen.getByText('1st try ✓')).toBeTruthy();
  });

  it('câu cố định: ô 1 xám và không bấm được; chọn ô rồi chuyển nhãn sang ô khác', async () => {
    const c = ctx('order.label', {
      first: vi.fn().mockResolvedValue({ results: [ok(2, '1', false), ok(3, '2', false)], step: step({ item: 0, n: 2, count: 2, locked: ['1', '3'] }), finish: null }),
    });
    render(<TaskView task={para} ctx={c} />);
    expect((screen.getByRole('button', { name: '1 3, given in your book' }) as HTMLButtonElement).disabled).toBe(true);
    click(labelOf('Your order', '2'));
    click(labelOf('Your order', '1'));
    // Đổi ý: chọn lại ô 2 và lấy nhãn 1 đang ở ô 3.
    click(screen.getByRole('button', { name: '2 2, answered' }));
    click(labelOf('Your order', '1'));
    click(labelOf('Your order', '2'));
    click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText('Place 2 · 1 of 2');
    expect(c.api.first).toHaveBeenCalledWith(['1', '2']);
    expect(screen.queryByText(/\{|^order\.\w/)).toBeNull();
  });

  it('gửi lỗi mạng thì báo trên card', async () => {
    const c = ctx('order.label', { first: vi.fn().mockRejectedValue(new Error('x')) });
    render(<TaskView task={para} ctx={c} />);
    for (const l of ['1', '2']) click(labelOf('Your order', l));
    click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByText(defaultText('common.sendAnswersFail'));
  });
});

describe('short.blanks', () => {
  const type = (name: string, value: string) => fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } });
  it('1–2 ô mỗi câu; thiếu thì nhắc; sửa bằng gõ + Submit; lần sửa thứ 3 nhắc mở sách', async () => {
    const wrong = (tryNo: number) => ({ ok: false, item: 1, step: step({ item: 1, n: 2, tryNo, vi: 'gợi ý' }), finish: null });
    const repair = vi
      .fn()
      .mockResolvedValueOnce(wrong(3))
      .mockResolvedValueOnce(wrong(4))
      .mockResolvedValueOnce({ ok: true, item: 1, step: null, finish: finish({ items: [{ n: 2, answer: 'Do … wear', tries: 4, label: 'fourthPlus', fullLine: 'Do you wear it?', why: 'Use <b>Do</b>.' }] }) });
    const c = ctx('short.blanks', { first: vi.fn().mockResolvedValue({ results: [ok(1, 'live'), ok(2, 'Does … wear', false)], step: step({ item: 1, n: 2 }), finish: null }), repair });
    render(<TaskView task={blanks} ctx={c} />);
    type('Item 1', ' live ');
    type('Item 2, blank 1', 'Does');
    click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('button', { name: 'Fill in every blank first' })).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Item 2, blank 2' }).className).toContain('missing');
    type('Item 2, blank 2', 'wear');
    click(screen.getByText('Fill in every blank first'));
    await screen.findByTestId('try-again-card');
    expect(c.api.first).toHaveBeenCalledWith([['live'], ['Does', 'wear']]);
    expect(screen.getByText('1/2 correct')).toBeTruthy();
    const submit = () => within(screen.getByTestId('try-again-card')).getByRole('button', { name: /Submit|Fill in/ });
    click(submit());
    expect(repair).not.toHaveBeenCalled();
    type('Item 2, blank 1', 'Dos');
    type('Item 2, blank 2', 'wear');
    click(submit());
    await screen.findByText('Not yet.');
    expect(screen.queryByText(defaultText('common.book'))).toBeNull();
    // Chữ vừa gõ còn nguyên để sửa tiếp.
    expect((screen.getByRole('textbox', { name: 'Item 2, blank 1' }) as HTMLInputElement).value).toBe('Dos');
    await waitFor(() => expect((submit() as HTMLButtonElement).disabled).toBe(false));
    click(submit());
    await screen.findByText(defaultText('common.book'));
    type('Item 2, blank 1', 'Do');
    click(submit());
    await screen.findByText('60131 complete ✓');
    expect(repair).toHaveBeenLastCalledWith(1, ['Do', 'wear']);
    click(screen.getByRole('button', { name: 'See details' }));
    expect(screen.getByText('Do you wear it?')).toBeTruthy();
  });

  it('Enter sang ô kế tiếp; ở ô cuối chỉ đóng bàn phím, không tự nộp', () => {
    const c = ctx('short.blanks', {});
    render(<TaskView task={blanks} ctx={c} />);
    const box = (n: string) => screen.getByRole('textbox', { name: n });
    box('Item 1').focus();
    fireEvent.keyDown(box('Item 1'), { key: 'Enter' });
    expect(document.activeElement).toBe(box('Item 2, blank 1'));
    box('Item 2, blank 2').focus();
    fireEvent.keyDown(box('Item 2, blank 2'), { key: 'Enter' });
    expect(document.activeElement).not.toBe(box('Item 2, blank 2'));
    expect(c.api.first).not.toHaveBeenCalled();
  });
});
