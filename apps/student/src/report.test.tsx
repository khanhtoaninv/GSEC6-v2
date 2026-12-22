// @vitest-environment happy-dom
// Báo cáo trong chat và lời mừng xong Lesson (Spec 10.2, 10.3, 12).
import type { Me, Report, TaskList } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { Chat } from './chat/Chat';
import { LessonDone, ReportCard } from './report/ReportCard';
import { badges, cheer, reportChips, taskResult } from './report/model';

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  Element.prototype.scrollTo ??= function () {};
});
afterEach(cleanup);

const lesson: Report = {
  kind: 'lesson', code: '60110', grade: 6, unit: 1, unitName: 'My New School', lesson: 1, lessonTitle: null, done: 2, total: 3, complete: false,
  lessons: [{ lesson: 1, title: null, code: '60110', done: 2, total: 3, complete: false }, { lesson: 2, title: null, code: '60120', done: 6, total: 6, complete: true }],
  tasks: [
    { code: '60111', title: 'Words', lesson: 1, optional: false, runs: 1, result: { kind: 'scored', first: 4, total: 5 } },
    { code: '60115', title: 'Write', lesson: 1, optional: false, runs: 1, result: { kind: 'open', label: 'improved' } },
    { code: '60116', title: 'Talk', lesson: 1, optional: false, runs: 0, result: null },
  ],
  strengths: ['choose'], review: [{ code: '60111', title: 'Words' }], milestones: [1, 5], streak: 3,
};
const task = (result: Report['tasks'][number]['result']) => taskResult({ ...(lesson.tasks[0] as Report['tasks'][number]), result });

describe('chữ báo cáo', () => {
  it('kết quả từng mã; bài mở chỉ có nhãn (B7)', () => {
    expect(lesson.tasks.map(taskResult)).toEqual(['4 of 5 on the first try', 'Improved ✓', 'Not done yet']);
    expect(task({ kind: 'open', label: null })).toBe('Saved!');
    expect(task({ kind: 'saved' })).toBe('Saved!');
    expect(task({ kind: 'scale', average: 83 })).toBe('83/100');
    expect(task({ kind: 'scale', average: null })).toBe('Not checked');
  });
  it('lời khích lệ theo tiến độ; huy hiệu chỉ của Lesson đang xem, báo cáo Unit thì mọi Lesson', () => {
    expect(cheer(lesson).text).toMatch(/Keep going/);
    expect(cheer({ ...lesson, done: 3, complete: true }).text).toMatch(/All done/);
    expect(cheer({ ...lesson, done: 0 }).vi).toMatch(/Chưa có bài nào/);
    expect(badges(lesson)).toEqual(['First task', '5 tasks']);
    expect(badges({ ...lesson, kind: 'unit', lesson: null })).toEqual(['Lesson 2', 'First task', '5 tasks']);
    expect(reportChips(lesson).map((c) => c.id)).toEqual(['60111', 'keypad']);
  });
});

describe('card', () => {
  it('Lesson: See results mở danh sách mã; Unit: dòng từng Lesson; chuỗi 1 ngày không hiện', () => {
    render(<ReportCard report={lesson} />);
    expect(screen.getByText('2 of 3 tasks done')).toBeTruthy();
    expect(screen.getByText('Days in a row: 3')).toBeTruthy();
    expect(screen.getByText('Choosing the right answer')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'See results' }));
    expect(screen.getByText('60115 · Write')).toBeTruthy();
    cleanup();
    render(<ReportCard report={{ ...lesson, kind: 'unit', code: '60100', lesson: null, tasks: [], strengths: [], review: [], streak: 1 }} />);
    expect(screen.queryByText(/Days in a row/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'See results' }));
    expect(screen.getByText('6/6')).toBeTruthy();
  });
  it('mừng xong Lesson nêu mã báo cáo', () => {
    render(<LessonDone lesson={2} report="60120" />);
    expect(screen.getByRole('status').textContent).toContain('Lesson 2 complete! Well done.');
    expect(screen.getByText(/60120/)).toBeTruthy();
  });
});

describe('mã báo cáo trong chat', () => {
  const me: Me = { id: 'u1', username: 'an', role: 'student', displayName: 'An', mustChangePassword: false, totpRequired: false };
  const list: TaskList = { grade: 6, unit: 1, unitName: null, tasks: [] };
  const show = (report: Api['report']) => {
    const api = { current: vi.fn().mockResolvedValue(null), tasks: vi.fn().mockResolvedValue(list), classes: vi.fn().mockResolvedValue({ classes: [], invites: [] }), open: vi.fn().mockRejectedValue(new ApiError(404, 'not_found')), report } as unknown as Api;
    render(<Chat api={api} me={me} onSignOut={() => undefined} onExpired={() => undefined} />);
    return api;
  };
  const type = (code: string) => {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: code } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  };

  it('gõ 60110 thì hiện card, chip làm lại mở đúng mã; mã không có thì nhắc cách ghi mã báo cáo', async () => {
    const report = vi.fn().mockResolvedValueOnce(lesson).mockRejectedValueOnce(new ApiError(404, 'not_found'));
    const api = show(report);
    type('60110');
    await screen.findByTestId('report-card');
    expect(report).toHaveBeenCalledWith('60110');
    fireEvent.click(screen.getByRole('button', { name: 'Do 60111 again' }));
    await waitFor(() => expect(api.open).toHaveBeenCalledWith('60111'));
    type('69900');
    await screen.findByText(/mã Lesson tận cùng bằng 0/);
  });
});
