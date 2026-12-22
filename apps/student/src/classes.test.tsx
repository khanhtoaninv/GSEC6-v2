// @vitest-environment happy-dom
// Menu ☰ và màn Lớp học của học sinh (Spec 10.4a mục 7).
import type { Me, MyClasses } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { Chat } from './chat/Chat';
import { ClassesScreen, classError } from './classes/ClassesScreen';
import { cleanCode } from './classes/CodeInput';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function () {};
});
afterEach(cleanup);

const me: Me = { id: 'u1', username: 'an', role: 'student', displayName: 'An', mustChangePassword: false, totpRequired: false };
const card = { name: '6A', grade: 6, teacher: 'Cô Lan', students: 12 };
const NONE: MyClasses = { classes: [], invites: [] };
const INVITED: MyClasses = { classes: [], invites: [{ ...card, id: 'i1' }] };
const IN: MyClasses = { classes: [{ ...card, id: 'c1' }], invites: [] };

function chatApi(over: Partial<Api>): Api {
  return { current: vi.fn().mockResolvedValue(null), tasks: vi.fn().mockResolvedValue({ grade: 6, unit: 1, unitName: null, tasks: [] }), classes: vi.fn().mockResolvedValue(NONE), ...over } as unknown as Api;
}
const chat = (api: Api, who: Me = me) => render(<Chat api={api} me={who} onSignOut={vi.fn()} onExpired={vi.fn()} />);

describe('Coach nhắc về lớp', () => {
  it('có lời mời: nút ☰ có chấm báo, chip Xem lời mời mở màn Lớp học, đóng thì về chat', async () => {
    chat(chatApi({ classes: vi.fn().mockResolvedValue(INVITED) }));
    fireEvent.click(await screen.findByRole('button', { name: 'Xem lời mời' }));
    const sheet = await screen.findByRole('dialog', { name: 'Lớp học' });
    expect(within(sheet).getByText('Khối 6 · Giáo viên Cô Lan · 12 học sinh')).toBeTruthy();
    expect(within(sheet).getByText(/cả bài làm trước khi vào lớp/)).toBeTruthy();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Về Coach' }));
    expect(screen.queryByRole('dialog', { name: 'Lớp học' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Menu, có lời mời vào lớp' })).toBeTruthy();
  });

  it('chưa ở lớp nào thì nhắc một câu; đã ở lớp, lỗi mạng hoặc Admin học thử thì không', async () => {
    chat(chatApi({}));
    expect(await screen.findByText(/Got a class code/)).toBeTruthy();
    cleanup();
    for (const classes of [vi.fn().mockResolvedValue(IN), vi.fn().mockRejectedValue(new ApiError(0, 'offline'))]) {
      chat(chatApi({ classes }));
      await waitFor(() => expect(classes).toHaveBeenCalled());
      expect(screen.queryByText(/Got a class code/)).toBeNull();
      cleanup();
    }
    const classes = vi.fn();
    chat(chatApi({ classes }), { ...me, role: 'admin' });
    expect(classes).not.toHaveBeenCalled();
  });

  it('menu: mở, đóng bằng Escape, vào Lớp học', async () => {
    chat(chatApi({}));
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    expect(screen.getByRole('navigation', { name: 'Menu' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('navigation', { name: 'Menu' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lớp học' }));
    expect(await screen.findByText(/Em chưa vào lớp nào/)).toBeTruthy();
  });
});

describe('màn Lớp học', () => {
  const show = (api: Partial<Api>, data: MyClasses | null = NONE) => {
    const p = { onChanged: vi.fn(), onClose: vi.fn(), onExpired: vi.fn() };
    render(<ClassesScreen api={api as Api} data={data} {...p} />);
    return p;
  };
  const type = (v: string) => fireEvent.change(screen.getByLabelText('Mã lớp'), { target: { value: v } });
  const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

  it('dán mã, xem trước rồi mới chấp nhận; "Không phải lớp của em" xóa mã', async () => {
    const previewClass = vi.fn().mockResolvedValue({ ...card, joined: false, inviteId: null });
    const joinClass = vi.fn().mockResolvedValue({ ok: true });
    const p = show({ previewClass, joinClass });
    type('abc-d23');
    press('Tìm lớp');
    await screen.findByText('6A');
    expect(previewClass).toHaveBeenCalledWith('ABCD23');
    expect(joinClass).not.toHaveBeenCalled();
    press('Không phải lớp của em');
    expect((screen.getByLabelText('Mã lớp') as HTMLInputElement).value).toBe('');
    type('ABCD23');
    press('Tìm lớp');
    fireEvent.click(await screen.findByRole('button', { name: 'Chấp nhận vào lớp' }));
    await screen.findByText('Em đã vào lớp 6A.');
    expect(p.onChanged).toHaveBeenCalledTimes(1);
  });

  it('mã có ký tự không dùng: báo ngay, không gọi máy chủ; đang ở lớp rồi thì không có nút vào', async () => {
    const previewClass = vi.fn().mockResolvedValue({ ...card, joined: true, inviteId: null });
    show({ previewClass });
    type('ABC0O1');
    press('Tìm lớp');
    expect(screen.getByText(/không có số 0/)).toBeTruthy();
    expect(previewClass).not.toHaveBeenCalled();
    type('ABCD23');
    press('Tìm lớp');
    await screen.findByText('Em đang ở lớp này rồi.');
    expect(screen.queryByRole('button', { name: 'Chấp nhận vào lớp' })).toBeNull();
  });

  it('nhập mã của lớp đã mời: chỉ hiện một thẻ; bỏ xem trước thì lời mời hiện lại', async () => {
    const previewClass = vi.fn().mockResolvedValue({ ...card, joined: false, inviteId: 'i1' });
    show({ previewClass }, INVITED);
    type('ABCD23');
    press('Tìm lớp');
    await screen.findByRole('button', { name: 'Chấp nhận vào lớp' });
    expect(screen.getAllByText('6A')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Từ chối' })).toBeNull();
    press('Không phải lớp của em');
    expect(screen.getByRole('button', { name: 'Từ chối' })).toBeTruthy();
  });

  it('nhận, từ chối lời mời; lời mời đã bị hủy thì báo và tải lại', async () => {
    const answerInvite = vi.fn().mockRejectedValueOnce(new ApiError(404, 'not_found')).mockResolvedValue({ ok: true });
    const p = show({ answerInvite }, INVITED);
    press('Chấp nhận');
    await screen.findByText('Lời mời này không còn nữa.');
    expect(p.onChanged).toHaveBeenCalledTimes(1);
    press('Từ chối');
    await screen.findByText('Đã từ chối lời mời.');
    expect(answerInvite).toHaveBeenLastCalledWith('i1', 'decline');
    press('Chấp nhận');
    await screen.findByText('Em đã vào lớp 6A.');
  });

  it('rời lớp phải xác nhận; hết phiên thì về đăng nhập', async () => {
    const leaveClass = vi.fn().mockResolvedValueOnce({ ok: true }).mockRejectedValueOnce(new ApiError(401, 'unauthenticated'));
    const p = show({ leaveClass }, IN);
    press('Rời lớp');
    expect(leaveClass).not.toHaveBeenCalled();
    expect(screen.getByText(/Kết quả của em vẫn giữ/)).toBeTruthy();
    press('Ở lại');
    expect(screen.queryByText(/Kết quả của em vẫn giữ/)).toBeNull();
    press('Rời lớp');
    press('Rời lớp');
    await screen.findByText('Em đã rời lớp 6A.');
    press('Rời lớp');
    press('Rời lớp');
    await waitFor(() => expect(p.onExpired).toHaveBeenCalled());
  });

  it('câu báo lỗi và cách làm sạch mã', () => {
    expect(classError(new ApiError(404, 'not_found', { remaining: 3 }))).toContain('3 lần');
    expect(classError(new ApiError(429, 'rate_limited', { retryAfterMs: 900_000 }))).toContain('15 phút');
    expect(classError(new ApiError(0, 'offline'))).toMatch(/kết nối/);
    expect(classError(new ApiError(409, 'conflict'))).toMatch(/đang ở lớp/);
    expect(classError(new ApiError(400, 'invalid'))).toMatch(/số 0/);
    expect(classError(new ApiError(500, 'internal'))).toMatch(/Có lỗi/);
    expect(classError(new Error('x'))).toMatch(/Có lỗi/);
    expect(cleanCode(' ab-c d2345')).toBe('ABCD23');
    show({}, null);
    expect(screen.getByText('Đang tải…')).toBeTruthy();
  });
});
