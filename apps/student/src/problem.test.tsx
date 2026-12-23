// @vitest-environment happy-dom
// "Báo lỗi" trong menu ☰ (Q6 của GĐ4) và câu Coach sửa ở Cấu hình.
import type { Me } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { App } from './app/App';
import { setChatTexts } from './app/chatTexts';
import { Chat } from './chat/Chat';
import { ProblemScreen, problemError } from './problem/ProblemScreen';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function () {};
});
afterEach(() => {
  cleanup();
  setChatTexts(undefined);
});

const me: Me = { id: 'u1', username: 'an', role: 'student', displayName: 'An', mustChangePassword: false, totpRequired: false };
const chatApi = (over: Partial<Api> = {}) =>
  ({
    me: vi.fn().mockResolvedValue(me),
    current: vi.fn().mockResolvedValue(null),
    tasks: vi.fn().mockResolvedValue({ grade: 6, unit: 1, unitName: null, tasks: [] }),
    classes: vi.fn().mockResolvedValue({ classes: [], invites: [] }),
    ...over,
  }) as unknown as Api;
const box = () => screen.getByRole('textbox', { name: 'Em thấy lỗi gì?' }) as HTMLTextAreaElement;
const sendButton = () => screen.getByRole('button', { name: /^Gửi$/ }) as HTMLButtonElement;

describe('báo lỗi', () => {
  it('mở từ menu, chưa mở bài nào thì gửi không kèm mã; quay lại chat', async () => {
    const reportProblem = vi.fn().mockResolvedValue({ left: 4 });
    render(<Chat api={chatApi({ reportProblem })} me={me} onSignOut={vi.fn()} onExpired={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Báo lỗi' }));
    expect(screen.getByRole('dialog', { name: 'Báo lỗi' })).toBeTruthy();
    expect(screen.getByText('Em chưa mở bài nào.')).toBeTruthy();
    expect(sendButton().disabled).toBe(true);
    fireEvent.change(box(), { target: { value: '  Nút không bấm được ' } });
    fireEvent.click(sendButton());
    await screen.findByText(/còn gửi được 4 lần/);
    expect(reportProblem).toHaveBeenCalledWith({ text: 'Nút không bấm được', code: null, version: expect.stringMatching(/^\d+\.\d+\.\d+$/) });
    expect(box().value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Về Coach' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('kèm mã bài đang mở; gửi lỗi thì giữ chữ; hết phiên thì về đăng nhập', async () => {
    const onExpired = vi.fn();
    const reportProblem = vi.fn().mockRejectedValueOnce(new ApiError(429, 'rate_limited')).mockRejectedValueOnce(new ApiError(401, 'unauthenticated'));
    render(<ProblemScreen api={{ reportProblem }} code="60113" onClose={vi.fn()} onExpired={onExpired} />);
    expect(screen.getByText('Bài đang mở: 60113')).toBeTruthy();
    fireEvent.change(box(), { target: { value: 'sai' } });
    expect(screen.getByText('3/500')).toBeTruthy();
    fireEvent.click(sendButton());
    await screen.findByText(/đã gửi đủ 5 lần/);
    expect(box().value).toBe('sai');
    fireEvent.click(sendButton());
    await waitFor(() => expect(onExpired).toHaveBeenCalled());
  });

  it('câu báo khi mất mạng và lỗi khác', () => {
    expect(problemError(new ApiError(0, 'offline'))).toMatch(/kết nối/);
    expect(problemError(new Error('x'))).toMatch(/Có lỗi/);
  });
});

describe('câu Coach theo Cấu hình', () => {
  it('đăng nhập xong thì dùng câu Admin đã sửa, câu khác giữ mặc định', async () => {
    render(<App api={chatApi({ me: vi.fn().mockResolvedValue({ ...me, chatTexts: { 'chat.hello': 'Welcome, {name}!' } }) })} />);
    expect(await screen.findByText(/^Welcome, An!/)).toBeTruthy();
    expect(screen.getByText(/Do the task in your book/)).toBeTruthy();
  });
});
