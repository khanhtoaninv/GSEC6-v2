// @vitest-environment happy-dom
import type { Me, OpenTask, TaskList } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { App } from './app/App';
import { Crash } from './app/Crash';
import { prefs } from './app/prefs';
import { fill } from './app/ui';
import { Chat } from './chat/Chat';
import { activeTask, closeOldChips, collapseTasks, type Item } from './chat/model';
import { keypadChips, keypadTarget, resolveInput } from './chat/resolve';
import { ChangePassword, changeError, checkNew } from './session/ChangePassword';
import { Login, loginError } from './session/Login';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function () {};
});
afterEach(cleanup);

const list: TaskList = {
  grade: 6,
  unit: 1,
  unitName: 'My New School',
  tasks: [
    { code: '60113', title: 'School things', unit: 1, lesson: 1, taskNo: 3, done: true },
    { code: '60116', title: 'Talk', unit: 1, lesson: 1, taskNo: 6, done: false },
    { code: '60121', title: 'Lan', unit: 1, lesson: 2, taskNo: 1, done: false },
  ],
};
const me: Me = { id: 'u1', username: 'an', role: 'student', displayName: 'An', mustChangePassword: false, totpRequired: false };
const ready = (code: string): OpenTask => ({
  status: 'ready',
  task: { code, title: 'School things', intro: { heading: 'h', body: 'Tap your answer.' }, introVi: 'Chọn đáp án.', form: 'choose.matrix', body: { labels: ['a', 'b'], items: [{}] } },
  texts: { 'common.submit': 'Submit', 'common.yourAnswers': 'Your answers', 'common.answered': '{done}/{n} answered', 'finish.title': '{code} complete ✓' },
  params: {},
});

function fakeApi(over: Partial<Api> = {}): Api {
  return {
    me: vi.fn().mockResolvedValue(me),
    login: vi.fn().mockResolvedValue(me),
    logout: vi.fn().mockResolvedValue({ ok: true }),
    changePassword: vi.fn().mockResolvedValue(me),
    current: vi.fn().mockResolvedValue(null),
    tasks: vi.fn().mockResolvedValue(list),
    open: vi.fn().mockImplementation(async (code: string) => ready(code)),
    start: vi.fn().mockResolvedValue({ attemptId: 'at1' }),
    first: vi.fn(),
    repair: vi.fn(),
    unit: vi.fn(),
    save: vi.fn(),
    abandon: vi.fn().mockResolvedValue({ ok: true }),
    classes: vi.fn().mockResolvedValue({ classes: [], invites: [] }),
    ...over,
  } as Api;
}

describe('hiểu chữ học sinh gõ', () => {
  it('mã 5 số, mã báo cáo, 3 số cuối, chữ', () => {
    expect(resolveInput(' 60113 ', list)).toEqual({ kind: 'open', code: '60113' });
    expect(resolveInput('60110', list)).toEqual({ kind: 'report', code: '60110' });
    expect(resolveInput('60100', list)).toEqual({ kind: 'report', code: '60100' });
    expect(resolveInput('50113', list)).toEqual({ kind: 'digits' });
    expect(resolveInput('121', list)).toEqual({ kind: 'open', code: '60121' });
    expect(resolveInput('999', list)).toEqual({ kind: 'noEnd', digits: '999' });
    expect(resolveInput('1234', list)).toEqual({ kind: 'digits' });
    expect(resolveInput('how do I do this?', list)).toEqual({ kind: 'fixed' });
    const many = { ...list, tasks: [...list.tasks, { ...list.tasks[0], code: '61113', unit: 11 } as TaskList['tasks'][number]] };
    expect(resolveInput('113', many)).toEqual({ kind: 'which', digits: '113', codes: ['60113', '61113'] });
  });
  it('keypad: mã sẽ mở, tên bài, chip Lesson', () => {
    expect(keypadTarget('60113', list)).toEqual({ code: '60113', title: 'School things' });
    expect(keypadTarget('60199', list)).toEqual({ code: '60199', title: null });
    expect(keypadTarget('60110', list)).toEqual({ code: '60110', title: 'Lesson 1 report' });
    expect(keypadTarget('60100', list)).toEqual({ code: '60100', title: 'Unit 1 report' });
    expect(keypadTarget('121', list)).toEqual({ code: '60121', title: 'Lan' });
    expect(keypadTarget('60', list)).toEqual({ code: null, title: null });
    expect(keypadChips('', list, 1).map((c) => c.code)).toEqual(['60113', '60116']);
    expect(keypadChips('6012', list, 1).map((c) => c.code)).toEqual(['60121']);
    expect(keypadChips('121', list, 1)[0]).toMatchObject({ code: '60121', match: true });
    expect(keypadChips('', null, 1)).toEqual([]);
  });
});

describe('mô hình chat', () => {
  const task = { id: 't', kind: 'task', code: '60113', done: false } as unknown as Item;
  it('bài đang dở, thu gọn card cũ, khóa chip cũ', () => {
    expect(activeTask([task])).toBe(task);
    expect(activeTask([{ ...task, done: true } as Item])).toBeNull();
    const c = collapseTasks([task, { ...task, id: 'u', code: '60116', done: true } as Item], { done: (x) => `✓ ${x}`, notDone: (x) => `${x} ·` });
    expect(c.map((i) => (i.kind === 'line' ? i.text : ''))).toEqual(['60113 ·', '✓ 60116']);
    const chips = closeOldChips([{ id: 'c', kind: 'chips', chips: [], chosen: null }]);
    expect(chips[0]).toMatchObject({ chosen: '' });
  });
});

describe('đăng nhập', () => {
  it('sai mật khẩu, bị khóa, mất mạng: câu báo rõ', () => {
    expect(loginError(new ApiError(401, 'invalid_login')).text).toMatch(/Wrong/);
    expect(loginError(new ApiError(429, 'rate_limited', { retryAfterMs: 600_000 })).text).toContain('10 minutes');
    expect(loginError(new ApiError(0, 'offline')).text).toMatch(/connect/);
    expect(loginError(new Error('x')).text).toMatch(/wrong/);
    expect(fill('{a}-{b}', { a: 1 })).toBe('1-{b}');
  });
  it('đăng nhập đúng thì vào; sai thì báo và xóa mật khẩu; giáo viên bị chặn', async () => {
    const onIn = vi.fn();
    const login = vi.fn().mockRejectedValueOnce(new ApiError(401, 'invalid_login')).mockResolvedValueOnce({ ...me, role: 'teacher' }).mockResolvedValueOnce(me);
    render(<Login api={{ login }} onIn={onIn} />);
    const user = screen.getByLabelText('Username or email');
    const pw = screen.getByLabelText('Password');
    fireEvent.change(user, { target: { value: 'an' } });
    fireEvent.change(pw, { target: { value: 'sai' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByText('Wrong username or password.');
    expect((pw as HTMLInputElement).value).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect((pw as HTMLInputElement).type).toBe('text');
    fireEvent.change(pw, { target: { value: 'dung-roi-1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByText(/This app is for students/);
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(onIn).toHaveBeenCalledWith(me));
  });
});

describe('đổi mật khẩu', () => {
  it('kiểm ở máy: ngắn, trùng, nhập lại khác', () => {
    expect(checkNew('tam12345', 'short', 'short')).toMatch(/8 characters/);
    expect(checkNew('tam12345', 'tam12345', 'tam12345')).toMatch(/different/);
    expect(checkNew('tam12345', 'moi-12345', 'moi-12346')).toMatch(/not the same/);
    expect(checkNew('tam12345', 'moi-12345', 'moi-12345')).toBeNull();
    expect(changeError(new ApiError(401, 'invalid_login'))).toMatch(/temporary/);
    expect(changeError(new ApiError(400, 'weak_password', { problems: ['same'] }))).toMatch(/different/);
    expect(changeError(new ApiError(400, 'weak_password', { problems: ['tooShort'] }))).toMatch(/8 characters/);
    expect(changeError(new ApiError(429, 'rate_limited', { retryAfterMs: 120_000 }))).toMatch(/2 minutes/);
    expect(changeError(new ApiError(0, 'offline'))).toMatch(/connect/);
    expect(changeError(new Error('x'))).toMatch(/wrong/);
  });
  it('lưu được thì báo về App', async () => {
    const onDone = vi.fn();
    const changePassword = vi.fn().mockRejectedValueOnce(new ApiError(401, 'invalid_login')).mockResolvedValueOnce(me);
    render(<ChangePassword api={{ changePassword }} onDone={onDone} />);
    fireEvent.change(screen.getByLabelText('Temporary password'), { target: { value: 'tam12345' } });
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'moi-12345' } });
    fireEvent.change(screen.getByLabelText('New password again'), { target: { value: 'moi-1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
    expect(await screen.findByText(/not the same/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('New password again'), { target: { value: 'moi-12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
    await screen.findByText(/temporary password is not right/);
    fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(me));
  });
});

const send = (text: string) => {
  fireEvent.change(screen.getByRole('textbox', { name: 'Ask your Coach…' }), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
};

describe('chat', () => {
  it('chào theo tên; gõ chữ thì Coach nhắc mã; dạng chưa có thì chat.later', async () => {
    const api = fakeApi({ open: vi.fn().mockResolvedValue({ status: 'later', code: '60116', title: 'Talk' }) });
    render(<Chat api={api} me={me} onSignOut={vi.fn()} onExpired={vi.fn()} />);
    expect(screen.getByText(/^Hi An! I'm your Coach\. Do the task in your book/)).toBeTruthy();
    send('hello?');
    expect(await screen.findByText(/Right now I can open tasks by their code/)).toBeTruthy();
    send('60116');
    expect(await screen.findByText('This task opens in a later version of the App.')).toBeTruthy();
    send('999');
    expect(await screen.findByText(/No task ends in/)).toBeTruthy();
    send('12');
    expect(await screen.findByText(/Task codes have 5 digits/)).toBeTruthy();
  });

  it('mở mã: lời Coach + card; mở mã khác khi đang làm thì hỏi Keep going / Switch; Switch bỏ lượt cũ', async () => {
    const api = fakeApi();
    render(<Chat api={api} me={{ ...me, displayName: null }} onSignOut={vi.fn()} onExpired={vi.fn()} />);
    await waitFor(() => expect(api.tasks).toHaveBeenCalled());
    send('113');
    await screen.findByTestId('work-card');
    // Đang làm bài thì đầu trang nói đang ở bài nào.
    expect(document.querySelector('.top')?.textContent).toContain('60113 · School things');
    expect(screen.getByText('Unit 1 · Lesson 1')).toBeTruthy();
    expect(screen.getByText('Tap your answer.')).toBeTruthy();
    // Trình đọc màn hình đọc tin mới của Coach, không đọc lại từng thay đổi trong card bài.
    const log = screen.getByRole('log', { name: 'Chat with your Coach' });
    expect(log.contains(screen.getByText('Tap your answer.'))).toBe(true);
    expect(screen.getByTestId('work-card').closest('[aria-live="off"]')).toBeTruthy();
    expect(screen.getByText('Chọn đáp án.').lang).toBe('vi');
    send('60121');
    await screen.findByRole('button', { name: 'Switch' });
    fireEvent.click(screen.getByRole('button', { name: 'Keep going' }));
    expect((screen.getByRole('button', { name: 'Switch' }) as HTMLButtonElement).disabled).toBe(true);
    send('60121');
    await waitFor(() => expect(screen.getAllByRole('button', { name: 'Switch' })).toHaveLength(2));
    fireEvent.click(screen.getAllByRole('button', { name: 'Switch' })[1] as HTMLElement);
    await waitFor(() => expect(api.abandon).toHaveBeenCalledWith('at1'));
    expect(await screen.findByText('60113 · not finished')).toBeTruthy();
    send('60121');
    expect(await screen.findByRole('button', { name: 'Start again' })).toBeTruthy();
  });

  it('mã không có thì báo; hết phiên thì về đăng nhập; mất mạng thì Coach báo', async () => {
    const expired = vi.fn();
    const api = fakeApi({
      open: vi.fn().mockRejectedValueOnce(new ApiError(404, 'not_found')).mockRejectedValueOnce(new ApiError(0, 'offline')).mockRejectedValueOnce(new ApiError(401, 'unauthenticated')),
    });
    render(<Chat api={api} me={me} onSignOut={vi.fn()} onExpired={expired} />);
    send('60199');
    expect(await screen.findByText(/find/)).toBeTruthy();
    send('60198');
    expect(await screen.findByText(/can't reach the server/)).toBeTruthy();
    send('60197');
    await waitFor(() => expect(expired).toHaveBeenCalled());
  });

  it('xong bài: Coach nhắc mã kế với chip Enter code và →; → mở mã kế; Reset mở lượt mới', async () => {
    const api = fakeApi({
      first: vi.fn().mockResolvedValue({
        results: [{ n: 1, answer: 'a', ok: true }],
        step: null,
        finish: { kind: 'scored', items: [], firstCount: 1, total: 1, next: { code: '60116', title: 'Talk' }, unitDone: false },
      }),
    });
    render(<Chat api={api} me={me} onSignOut={vi.fn()} onExpired={vi.fn()} />);
    send('60113');
    await screen.findByTestId('work-card');
    fireEvent.click(screen.getByRole('button', { name: '1 a' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('60116')).toBeTruthy();
    expect(document.querySelector('.top')?.textContent).toContain('Ready · enter a code');
    expect(screen.queryByText('Unit 1 · Lesson 1')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    await waitFor(() => expect(api.start).toHaveBeenCalledTimes(2));
    await screen.findByTestId('work-card');
    // Bài vừa làm lại đang dở: chip → hỏi trước như khi gõ mã (Spec 4.4).
    fireEvent.click(screen.getByRole('button', { name: '60116' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Switch' }));
    await waitFor(() => expect(api.open).toHaveBeenLastCalledWith('60116'));
  });

  it('keypad mở từ header, gõ 3 số rồi Open; chip Enter code mở keypad', async () => {
    const api = fakeApi({
      first: vi.fn().mockResolvedValue({ results: [{ n: 1, answer: 'a', ok: true }], step: null, finish: { kind: 'scored', items: [], firstCount: 1, total: 1, next: null, unitDone: true } }),
    });
    render(<Chat api={api} me={me} onSignOut={vi.fn()} onExpired={vi.fn()} />);
    await waitFor(() => expect(api.tasks).toHaveBeenCalled());
    fireEvent.click(screen.getAllByRole('button', { name: 'Enter code' })[0] as HTMLElement);
    for (const d of ['1', '1', '3']) fireEvent.click(screen.getByRole('button', { name: d }));
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    await screen.findByTestId('work-card');
    fireEvent.click(screen.getByRole('button', { name: '1 a' }));
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('You finished Unit 1!')).toBeTruthy();
  });
});

describe('bài Từng đơn vị trong chat', () => {
  const seq: OpenTask = {
    status: 'ready',
    task: { code: '60133', title: 'Adverbs', intro: { heading: 'h', body: 'Read.' }, introVi: 'Đọc.', form: 'short.sentence', body: { unit: 'Sentence', items: [{}, {}] } },
    texts: { 'common.submit': 'Submit', 'input.speak': 'Speak', 'input.type': 'Type', 'input.tapRecord': 'Tap to record' },
    params: { modes: ['speak', 'type'], defaultMode: 'speak', stepMs: 0 },
  };
  it('gửi câu lên /unit kèm cách nhập; cách nhập nhớ trên máy cho lần mở sau', async () => {
    localStorage.clear();
    const unit = vi.fn().mockResolvedValue({ ok: true, item: 0, label: 'first', step: null, finish: null });
    const api = fakeApi({ open: vi.fn().mockResolvedValue(seq), unit });
    render(<Chat api={api} me={me} onSignOut={vi.fn()} onExpired={vi.fn()} />);
    const send = async () => {
      fireEvent.change(screen.getByPlaceholderText('Ask your Coach…'), { target: { value: '60133' } });
      fireEvent.click(screen.getByRole('button', { name: 'Send' }));
      await screen.findByTestId('unit-card');
    };
    await send();
    expect(screen.getByText('Tap to record')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Type' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Sentence 1' }), { target: { value: 'I read.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await screen.findByRole('heading', { name: 'Sentence 2' });
    expect(unit).toHaveBeenCalledWith('at1', 0, 'I read.', 'type');
    cleanup();
    render(<Chat api={api} me={me} onSignOut={vi.fn()} onExpired={vi.fn()} />);
    await send();
    expect(screen.getByRole('textbox', { name: 'Sentence 1' })).toBeTruthy();
  });

  it('trình duyệt chặn localStorage thì App vẫn chạy', () => {
    const blocked = vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(prefs.get('x')).toBeNull();
    expect(() => prefs.set('x', '1')).not.toThrow();
    blocked.mockRestore();
  });
});

describe('màn báo lỗi', () => {
  it('nói rõ bằng hai thứ tiếng và cho tải lại', () => {
    const onReload = vi.fn();
    render(<Crash onReload={onReload} />);
    expect(screen.getByRole('alert').textContent).toMatch(/Something went wrong.*App gặp lỗi/);
    fireEvent.click(screen.getByRole('button', { name: 'Load again' }));
    expect(onReload).toHaveBeenCalledOnce();
  });
});

describe('App', () => {
  it('chưa đăng nhập thì màn đăng nhập; mật khẩu tạm thì màn đổi mật khẩu; xong thì chat; đăng xuất', async () => {
    const api = fakeApi({ me: vi.fn().mockRejectedValue(new ApiError(401, 'unauthenticated')), login: vi.fn().mockResolvedValue({ ...me, mustChangePassword: true }) });
    render(<App api={api} />);
    await screen.findByRole('heading', { name: 'Sign in' });
    fireEvent.change(screen.getByLabelText('Username or email'), { target: { value: 'an' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'tam12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await screen.findByRole('heading', { name: 'New password' });
    fireEvent.change(screen.getByLabelText('Temporary password'), { target: { value: 'tam12345' } });
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'moi-12345' } });
    fireEvent.change(screen.getByLabelText('New password again'), { target: { value: 'moi-12345' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save password' }));
    await screen.findByText(/Hi An! I'm your Coach\./);
    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    await screen.findByRole('heading', { name: 'Sign in' });
    expect(api.logout).toHaveBeenCalled();
  });
});
