// @vitest-environment happy-dom
// Trang Giáo viên (Spec 10.4): lớp, lời mời, tiến độ, câu sai nhiều, chi tiết học sinh, CSV.
import type { AttemptWork, ClassDetail, ClassMistakes, ClassProgress, ClassSummary, Report, StudentWork } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { At, answer } from './app/testing';
import { ClassesPage } from './classes/ClassesPage';
import { inviteMessage } from './classes/ClassPage';
import { csvCell, progressCsv } from './classes/csv';
import { cellText, resultText } from './classes/labels';

afterEach(cleanup);

const summary: ClassSummary = { id: 'c1', name: '6A', grade: 6, teacher: 'Cô Lan', joinCode: 'ABCD23', students: 1, pending: 1 };
const detail: ClassDetail = { ...summary, members: [{ id: 's1', name: 'Nguyễn An', username: 'an', joinedAt: 0 }], invites: [{ id: 'i1', username: 'binh', createdAt: 0 }] };
const units = [{ unit: 1, name: 'My New School' }, { unit: 2, name: null }];
const progress: ClassProgress = {
  unit: 2,
  units,
  tasks: [
    { code: '60211', title: 'A', lesson: 1 },
    { code: '60212', title: 'B', lesson: 1 },
    { code: '60221', title: 'C', lesson: 2 },
  ],
  students: [
    {
      id: 's1',
      name: 'Nguyễn An',
      username: 'an',
      cells: [
        { status: 'done', runs: 2, result: { kind: 'scored', first: 4, total: 5 } },
        { status: 'done', runs: 1, result: { kind: 'open', label: 'improved' } },
        { status: 'started', runs: 0, result: null },
      ],
    },
  ],
};
const mistakes: ClassMistakes = { unit: 2, units, tasks: [{ code: '60211', title: 'A', items: [{ n: 3, text: 'She is my friend.', students: 4, missed: 3 }] }] };
const head = { id: 'a1', code: '60211', title: 'A', status: 'finished' as const, startedAt: 0, finishedAt: 1, result: { kind: 'scored' as const, first: 4, total: 5 } };
const work: StudentWork = { unit: 2, units, grade: 6, student: { id: 's1', name: 'Nguyễn An', username: 'an' }, attempts: [head, { ...head, id: 'a2', status: 'abandoned', result: null }] };
const attempt: AttemptWork = {
  ...head,
  criteria: [{ text: 'Main idea', label: 'ready' }],
  items: [{ n: 1, text: 'I have a bag.', answers: ['b', 'a'], label: 'second', tries: 2, hintsUsed: 1, inputMode: 'tap' }],
};

const report: Report = {
  kind: 'unit', code: '60200', grade: 6, unit: 2, unitName: null, lesson: null, lessonTitle: null, done: 1, total: 3, complete: false,
  lessons: [{ lesson: 1, title: 'Getting started', code: '60210', done: 1, total: 1, complete: true }, { lesson: 2, title: null, code: '60220', done: 0, total: 2, complete: false }],
  tasks: [
    { code: '60211', title: 'A', lesson: 1, optional: false, runs: 2, result: { kind: 'open', label: 'kept' } },
    { code: '60221', title: 'C', lesson: 2, optional: true, runs: 0, result: null },
  ],
  strengths: ['repeat'], review: [{ code: '60211', title: 'A' }], milestones: [1], streak: 2,
};

function fakeApi(over: Partial<Api> = {}): Api {
  const ok = () => vi.fn().mockResolvedValue({ ok: true });
  return {
    classes: vi.fn().mockResolvedValue({ classes: [summary] }),
    createClass: vi.fn().mockResolvedValue({ id: 'c2' }),
    classDetail: vi.fn().mockResolvedValue(detail),
    setGrade: ok(),
    invite: ok(),
    cancelInvite: ok(),
    removeStudent: ok(),
    progress: vi.fn().mockResolvedValue(progress),
    mistakes: vi.fn().mockResolvedValue(mistakes),
    studentWork: vi.fn().mockResolvedValue(work),
    attemptWork: vi.fn().mockResolvedValue(attempt),
    report: vi.fn().mockResolvedValue(report),
    recording: vi.fn().mockResolvedValue(new Blob(['x'], { type: 'audio/wav' })),
    accounts: vi.fn().mockResolvedValue({ accounts: [{ id: 'g1', role: 'teacher', status: 'active', username: 'co-lan', fullName: 'Cô Lan' }, { id: 's1', role: 'student', status: 'active', username: 'an', fullName: 'An' }] }),
    ...over,
  } as unknown as Api;
}
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
async function openClass(api: Api) {
  render(<At>{(nav) => <ClassesPage api={api} admin={false} nav={nav} />}</At>);
  fireEvent.click(await screen.findByRole('button', { name: 'Mở lớp 6A' }));
  await screen.findByRole('heading', { name: '6A' });
}

describe('danh sách lớp', () => {
  it('giáo viên tạo lớp theo khối; Admin phải chọn giáo viên', async () => {
    const api = fakeApi();
    render(<At>{(nav) => <ClassesPage api={api} admin={false} nav={nav} />}</At>);
    await screen.findByText('ABCD23');
    fireEvent.change(screen.getByLabelText('Tên lớp'), { target: { value: ' 7B ' } });
    fireEvent.change(screen.getByLabelText('Khối'), { target: { value: '7' } });
    press('Tạo lớp');
    await screen.findByText('Đã tạo lớp "7B".');
    expect(api.createClass).toHaveBeenCalledWith({ name: '7B', grade: 7 });
    expect(api.classes).toHaveBeenCalledTimes(2);
    cleanup();
    render(<At>{(nav) => <ClassesPage api={api} admin nav={nav} />}</At>);
    await screen.findByRole('option', { name: 'Cô Lan (co-lan)' });
    // Ô chọn chỉ có dòng nhắc và giáo viên, không có học sinh.
    expect(within(screen.getByLabelText('Giáo viên')).getAllByRole('option')).toHaveLength(2);
    fireEvent.change(screen.getByLabelText('Tên lớp'), { target: { value: '8C' } });
    expect((screen.getByRole('button', { name: 'Tạo lớp' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Giáo viên'), { target: { value: 'g1' } });
    press('Tạo lớp');
    await waitFor(() => expect(api.createClass).toHaveBeenLastCalledWith({ name: '8C', grade: 6, teacherId: 'g1' }));
  });

  it('chưa có lớp nào; tải lỗi thì báo', async () => {
    render(<At>{(nav) => <ClassesPage api={fakeApi({ classes: vi.fn().mockResolvedValue({ classes: [] }) })} admin={false} nav={nav} />}</At>);
    await screen.findByText('Chưa có lớp nào.');
    cleanup();
    render(<At>{(nav) => <ClassesPage api={fakeApi({ classes: vi.fn().mockRejectedValue(new ApiError(0, 'offline')) })} admin={false} nav={nav} />}</At>);
    await screen.findByText(/Chưa kết nối/);
  });
});

describe('một lớp', () => {
  it('mời, hủy lời mời, bỏ học sinh có xác nhận, đổi khối có xác nhận', async () => {
    const api = fakeApi({ invite: vi.fn().mockRejectedValueOnce(new ApiError(429, 'rate_limited', { retryAfterMs: 120_000 })).mockResolvedValue({ ok: true }) });
    await openClass(api);
    fireEvent.change(screen.getByLabelText('Mời theo tên đăng nhập'), { target: { value: 'chi' } });
    press('Gửi lời mời');
    await screen.findByText(/Thử lại sau 2 phút/);
    press('Gửi lời mời');
    await screen.findByText(/Nếu tên đăng nhập đúng/);
    expect(api.invite).toHaveBeenLastCalledWith('c1', 'chi');
    press('Hủy lời mời binh');
    await screen.findByText('Đã hủy lời mời "binh".');
    press('Bỏ khỏi lớp: Nguyễn An');
    await answer('Giữ nguyên');
    expect(api.removeStudent).not.toHaveBeenCalled();
    press('Bỏ khỏi lớp: Nguyễn An');
    await answer('Bỏ khỏi lớp');
    await screen.findByText('Đã bỏ Nguyễn An khỏi lớp.');
    fireEvent.change(screen.getByLabelText('Khối của lớp'), { target: { value: '7' } });
    await answer('Đổi sang Khối 7');
    await screen.findByText('Đã đổi sang Khối 7.');
    expect(api.setGrade).toHaveBeenCalledWith('c1', 7);
  });

  it('sao chép mã và tin nhắn mẫu; trình duyệt chặn thì báo', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('x'));
    vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard);
    await openClass(fakeApi());
    press('Sao chép mã');
    await screen.findByText('Đã sao chép mã lớp.');
    press('Sao chép tin nhắn mẫu');
    await screen.findByText('Đã sao chép tin nhắn mẫu.');
    expect(writeText).toHaveBeenLastCalledWith(inviteMessage('6A', 'ABCD23'));
    press('Sao chép mã');
    await screen.findByText(/không cho sao chép/);
    // Sang phần khác thì dòng báo cũ mất.
    press('Tiến độ');
    expect(screen.queryByText(/không cho sao chép/)).toBeNull();
  });

  it('tiến độ theo Unit; bấm tên học sinh xem lượt làm rồi quay lại đúng bảng tiến độ', async () => {
    const api = fakeApi();
    await openClass(api);
    press('Tiến độ');
    const table = within(await screen.findByRole('region', { name: 'Bảng tiến độ' }));
    expect(table.getByText('4/5 đúng ngay')).toBeTruthy();
    expect(table.getByText('Đạt sau khi sửa')).toBeTruthy();
    expect(table.getByText('Đang dở')).toBeTruthy();
    expect(table.getByText('Lesson 2')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Unit'), { target: { value: '1' } });
    await waitFor(() => expect(api.progress).toHaveBeenLastCalledWith('c1', 1));
    fireEvent.click(await screen.findByRole('button', { name: 'Nguyễn An' }));
    await screen.findByText('Bỏ dở');
    expect(api.studentWork).toHaveBeenLastCalledWith('c1', 's1', 2);
    press('Xem bài 60211');
    await screen.findByText('Main idea: Đạt ngay');
    expect(screen.getByText('Đạt lần 2')).toBeTruthy();
    expect(screen.getAllByRole('listitem').map((x) => x.textContent)).toEqual(['b', 'a']);
    press('← Về lớp');
    await screen.findByRole('region', { name: 'Bảng tiến độ' });
  });

  it('nghe ghi âm: chỉ câu có bản ghi mới có nút, chỉ tải khi bấm; bản ghi mất thì báo', async () => {
    const recorded: AttemptWork = { ...attempt, items: [{ ...(attempt.items[0] as AttemptWork['items'][number]), recordingMs: 2000 }, { ...(attempt.items[0] as AttemptWork['items'][number]), n: 2 }] };
    const recording = vi.fn().mockRejectedValueOnce(new ApiError(404, 'not_found')).mockResolvedValue(new Blob(['x']));
    const api = fakeApi({ attemptWork: vi.fn().mockResolvedValue(recorded), recording });
    await openClass(api);
    fireEvent.click(await screen.findByRole('button', { name: 'Nguyễn An' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Xem bài 60211' }));
    await screen.findByRole('button', { name: 'Nghe câu 1' });
    expect(screen.queryByRole('button', { name: 'Nghe câu 2' })).toBeNull();
    expect(recording).not.toHaveBeenCalled();
    press('Nghe câu 1');
    await screen.findByText('Bản ghi không còn.');
    press('Nghe câu 1');
    await waitFor(() => expect(document.querySelector('audio')?.getAttribute('src')).toMatch(/^blob:/));
    expect(recording).toHaveBeenLastCalledWith('c1', 's1', 'a1', 1);
  });

  it('báo cáo: cả Unit rồi từng Lesson; bài mở chỉ có nhãn; mã không bắt buộc có ghi chú', async () => {
    const api = fakeApi();
    await openClass(api);
    fireEvent.click(await screen.findByRole('button', { name: 'Nguyễn An' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Báo cáo' }));
    await screen.findByText('1/3 mã bắt buộc');
    expect(api.report).toHaveBeenLastCalledWith('c1', 's1', '60200');
    expect(screen.getByText('Đọc theo mẫu')).toBeTruthy();
    expect(screen.getByText('Giữ bài chưa đạt')).toBeTruthy();
    expect(screen.getByText('Lesson 1, 1 mã')).toBeTruthy();
    expect(screen.getByText(/không bắt buộc/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Báo cáo'), { target: { value: '2' } });
    await waitFor(() => expect(api.report).toHaveBeenLastCalledWith('c1', 's1', '60220'));
  });

  it('câu sai nhiều hiện tỉ lệ; khối chưa có bài thì nói rõ', async () => {
    await openClass(fakeApi());
    press('Câu sai nhiều');
    expect((await screen.findByText(/3\/4 em/)).textContent).toBe('3/4 em (75%)');
    expect(screen.getByText('She is my friend.')).toBeTruthy();
    cleanup();
    await openClass(fakeApi({ mistakes: vi.fn().mockResolvedValue({ unit: null, units: [], tasks: [] }) }));
    press('Câu sai nhiều');
    await screen.findByText(/chưa có bài nào được xuất bản/);
  });
});

describe('chữ kết quả và CSV', () => {
  it('bài mở chỉ có nhãn; ô chưa làm để trống', () => {
    expect(resultText({ kind: 'scale', average: 83 })).toBe('83 điểm');
    expect(resultText({ kind: 'scale', average: null })).toBe('Chưa chấm');
    expect(resultText({ kind: 'saved' })).toBe('Đã lưu');
    expect(resultText({ kind: 'open', label: null })).toBe('Đã làm');
    expect(resultText(null)).toBe('Đã làm');
    expect(cellText({ status: 'none', runs: 0, result: null })).toBe('');
  });

  it('ô bắt đầu như công thức bị vô hiệu; dấu phẩy, nháy kép, xuống dòng được bọc', () => {
    expect(csvCell('=HYPERLINK("http://x")')).toBe('"\'=HYPERLINK(""http://x"")"');
    for (const s of ['+1', '-1', '@SUM(A1)', '  =1', '\t=1']) expect(csvCell(s).replace(/^"/, '').startsWith("'"), s).toBe(true);
    expect(csvCell('Nguyễn, An')).toBe('"Nguyễn, An"');
    expect(csvCell('Nguyễn An')).toBe('Nguyễn An');
    const text = progressCsv(progress);
    expect(text.charCodeAt(0)).toBe(0xfeff);
    expect(text.slice(1).split('\r\n')).toEqual(['Họ tên,Tên đăng nhập,60211,60212,60221', 'Nguyễn An,an,4/5 đúng ngay,Đạt sau khi sửa,Đang dở', '']);
  });
});
