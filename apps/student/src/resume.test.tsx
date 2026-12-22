// @vitest-environment happy-dom
// Mở lại App khi còn bài làm dở (Spec 4.5): Coach hỏi làm tiếp hay làm lại, không tự mở bài.
import type { CurrentAttempt, Me, OpenTask, ReadyTask, TaskList } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { Chat } from './chat/Chat';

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
const list: TaskList = {
  grade: 6,
  unit: 1,
  unitName: null,
  tasks: [
    { code: '60113', title: 'School things', unit: 1, lesson: 1, taskNo: 3, done: false },
    { code: '60121', title: 'Lan', unit: 1, lesson: 2, taskNo: 1, done: false },
  ],
};
const ready = (code: string): ReadyTask => ({
  status: 'ready',
  task: { code, title: 'School things', intro: { heading: 'h', body: 'Tap your answer.' }, introVi: '', form: 'choose.matrix', body: { labels: ['a', 'b', 'c'], items: [{}, {}] } } as ReadyTask['task'],
  texts: { 'common.tryAgain': 'Try again', 'common.firstTry': 'First try' },
  params: {},
});
const unfinished: NonNullable<CurrentAttempt['attempt']> = {
  attemptId: 'old',
  open: ready('60113'),
  progress: {
    flow: 'batch',
    results: [{ n: 1, answer: 'a', ok: true }, { n: 2, answer: 'a', ok: false }],
    fixed: [null, null],
    last: 'a',
    step: { item: 1, n: 2, tryNo: 2, order: 1, count: 1, hint: 'Look at picture 2.', vi: null, locked: ['a'] },
  },
};
const invited = { classes: [], invites: [{ id: 'i1', name: '6A', grade: 6, teacher: 'Cô Lan', students: 30 }] };

function setup(over: Partial<Api> = {}) {
  const api = {
    current: vi.fn().mockResolvedValue(unfinished),
    tasks: vi.fn().mockResolvedValue(list),
    classes: vi.fn().mockResolvedValue({ classes: [], invites: [] }),
    open: vi.fn().mockImplementation(async (code: string): Promise<OpenTask> => ready(code)),
    start: vi.fn().mockResolvedValue({ attemptId: 'new' }),
    repair: vi.fn().mockResolvedValue({ ok: false, step: { ...unfinished.progress.step, tryNo: 3, locked: ['a', 'c'] }, finish: null }),
    abandon: vi.fn().mockResolvedValue({ ok: true }),
    ...over,
  } as unknown as Api;
  render(<Chat api={api} me={me} onSignOut={vi.fn()} onExpired={vi.fn()} />);
  return api;
}
const send = (text: string) => {
  fireEvent.change(screen.getByRole('textbox', { name: 'Ask your Coach…' }), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
};
const button = (name: string) => screen.findByRole('button', { name });

describe('mở lại App khi còn bài làm dở', () => {
  it('Coach hỏi, có dòng tiếng Việt; Keep going: dựng lại đúng bước sửa trên lượt cũ, không mở lượt mới', async () => {
    const api = setup();
    fireEvent.click(await button('Keep going'));
    expect(screen.getByText(/làm dở 60113/).lang).toBe('vi');
    expect(await screen.findByTestId('try-again-card')).toBeTruthy();
    expect(screen.getByTestId('first-try-card')).toBeTruthy();
    expect(screen.queryByTestId('work-card')).toBeNull();
    expect(screen.getByText('Look at picture 2.')).toBeTruthy();
    expect(api.start).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '2 c' }));
    await waitFor(() => expect(api.repair).toHaveBeenCalledWith('old', 1, 'c'));
  });

  it('Start again: mở lượt mới từ đầu', async () => {
    const api = setup();
    fireEvent.click(await button('Start again'));
    expect(await screen.findByTestId('work-card')).toBeTruthy();
    expect(api.start).toHaveBeenCalledWith('60113', false);
  });

  it('gõ mã khác thì mở luôn; gõ lại chính mã đó thì hỏi lại', async () => {
    const api = setup();
    await button('Keep going');
    send('60113');
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Keep going' })).toHaveLength(2));
    expect(api.start).not.toHaveBeenCalled();
    send('60121');
    expect(await screen.findByTestId('work-card')).toBeTruthy();
    expect(api.start).toHaveBeenCalledWith('60121', false);
  });

  it('bài đã xong ở máy khác thì Keep going mở lại như mã mới', async () => {
    const api = setup({ current: vi.fn().mockResolvedValueOnce(unfinished).mockResolvedValue(null) });
    fireEvent.click(await button('Keep going'));
    expect(await screen.findByTestId('work-card')).toBeTruthy();
    expect(api.start).toHaveBeenCalledWith('60113', false);
  });

  it('câu hỏi này thay cho lời nhắc về lớp; không hỏi được máy chủ thì vẫn nhắc về lớp', async () => {
    setup({ classes: vi.fn().mockResolvedValue(invited) });
    await button('Keep going');
    expect(screen.queryByRole('button', { name: 'Xem lời mời' })).toBeNull();
    cleanup();
    setup({ current: vi.fn().mockRejectedValue(new ApiError(0, 'offline')), classes: vi.fn().mockResolvedValue(invited) });
    expect(await button('Xem lời mời')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Keep going' })).toBeNull();
  });
});
