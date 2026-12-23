// @vitest-environment happy-dom
// Các trang của phần 4D: Task Form, Nội dung phụ, Cấu hình, Giám sát.
import type { FormDetail, FormRow, MonitorSummary, SettingsView, TaskDetail } from '@gsec/content/private';
import { TaskDoc } from '@gsec/content/private';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHAT_TEXTS } from '@gsec/content';
import { ApiError, type Api } from './app/apiClient';
import { At, answer } from './app/testing';
import { ExtrasPage, filterExtras } from './extras/ExtrasPage';
import { FormsPage } from './forms/FormsPage';
import { MonitorPage } from './monitor/MonitorPage';
import { actionText, detailText, failureText } from './monitor/labels';
import { SettingsPage } from './settings/SettingsPage';
import { CHAT_GROUPS } from './settings/chatGroups';
import { filterTexts, putText } from './texts/TextRows';

afterEach(cleanup);

const ok = () => vi.fn().mockResolvedValue({ ok: true });
const asApi = (x: Partial<Record<keyof Api, unknown>>) => x as unknown as Api;
const guard = () => createRef<null>() as unknown as Parameters<typeof FormsPage>[0]['guard'];
const button = (name: string | RegExp) => screen.getByRole('button', { name }) as HTMLButtonElement;
const click = (name: string | RegExp) => fireEvent.click(button(name));
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

const docs = Object.values(import.meta.glob('../../../content/**/*.json', { eager: true, import: 'default' })).map((d) => TaskDoc.parse(d));
const doc = docs.find((d) => d.code === '60113') as TaskDoc;

describe('hàm nhỏ', () => {
  it('gõ lại đúng mặc định là không sửa; lọc theo chữ và theo mục đã sửa', () => {
    const item = { key: 'a.b', label: 'Nút gửi', usual: 'Submit' };
    expect(putText({}, item, 'Send')).toEqual({ 'a.b': 'Send' });
    expect(putText({ 'a.b': 'Send' }, item, 'Submit')).toEqual({});
    expect(filterTexts([item], {}, 'nút', false)).toHaveLength(1);
    expect(filterTexts([item], {}, '', true)).toHaveLength(0);
    expect(filterTexts([item], { 'a.b': 'Gửi đi' }, 'gửi đi', true)).toHaveLength(1);
  });
  it('tên thao tác, lỗi và chi tiết; tên lạ thì giữ nguyên', () => {
    expect([actionText('task.publish'), actionText('x.y')]).toEqual(['Xuất bản bài', 'x.y']);
    expect([failureText('timeout'), failureText('zzz')]).toEqual(['Quá giờ', 'zzz']);
    expect(detailText({ code: '60113', version: 2, ids: [1] })).toBe('bài 60113 · bản 2');
    expect(detailText({ from: '60113', to: '60119' })).toBe('từ 60113 · sang 60119');
    expect(detailText({ form: 'choose.matrix', invite: 'x-1', student: 'x-2', via: 'code' })).toBe('Chọn · ma trận · bằng mã lớp');
    expect(detailText({ ai: 'off', changed: ['chat.hello', 'chat.next'] })).toMatch(/: .+ · 2 câu$/);
    expect(detailText({ name: true, phone: true, zaloConsent: false, recordingConsent: true })).toBe('đổi họ tên · đổi số điện thoại · nhận tin Zalo: không đồng ý · lưu ghi âm: đồng ý');
    expect(detailText(null)).toBe('');
  });
  it('mỗi câu Coach nằm trong đúng một nhóm', () => {
    expect(CHAT_GROUPS.flatMap((g) => g.keys).sort()).toEqual(Object.keys(CHAT_TEXTS).sort());
  });
});

describe('Task Form', () => {
  const row: FormRow = { id: 'choose.matrix', version: 1, draft: false, liveVersion: 1, edited: 0, tasks: 1, overridden: 1 };
  const detail = (over: Partial<FormDetail> = {}): FormDetail => ({
    id: 'choose.matrix', version: 1, rev: 0, draft: false, liveVersion: 1, texts: {}, params: {},
    tasks: [{ id: 't1', code: '60113', title: 'School things', status: 'published', overrides: ['texts.common.submit'] }],
    ...over,
  });
  const setup = (over: Partial<Record<keyof Api, unknown>> = {}) => {
    const api = asApi({
      forms: vi.fn().mockResolvedValue({ forms: [row] }),
      form: vi.fn().mockResolvedValue(detail()),
      task: vi.fn().mockResolvedValue({ doc } as TaskDetail),
      preview: vi.fn().mockReturnValue(new Promise(() => undefined)),
      saveForm: ok(),
      publishForm: ok(),
      ...over,
    });
    const onOpenTask = vi.fn();
    render(<At>{(nav) => <FormsPage api={api} guard={guard()} nav={nav} onOpenTask={onOpenTask} />}</At>);
    return { api, onOpenTask };
  };
  const open = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Sửa Chọn · ma trận' }));
    await screen.findByRole('heading', { name: 'Chọn · ma trận' });
  };
  const SUBMIT = /^Nút gửi bài/;

  it('sửa chữ: chữ thiếu biến thì khóa lưu; lưu nháp gửi đúng phần đã sửa; về mặc định', async () => {
    const { api } = setup();
    await open();
    expect(button('Lưu nháp').disabled).toBe(true);
    expect(screen.getAllByText(/Bài có chữ riêng: 60113/)).toHaveLength(1);
    type(/^Dòng phụ đếm số câu của bài/, 'items');
    expect(screen.getByText(/Thiếu \{n\}/)).toBeTruthy();
    expect(button('Lưu nháp').disabled).toBe(true);
    click(/^Về mặc định: Dòng phụ đếm số câu/);
    type(SUBMIT, 'Send');
    vi.mocked(api.form).mockResolvedValue(detail({ version: 2, draft: true, texts: { 'common.submit': 'Send' } }));
    click('Lưu nháp');
    await screen.findByText(/Đã lưu nháp/);
    expect(api.saveForm).toHaveBeenCalledWith('choose.matrix', expect.objectContaining({ version: 1, rev: 0 }), { texts: { 'common.submit': 'Send' }, params: {} });
    expect(screen.getByText(/nháp v2 chưa xuất bản/)).toBeTruthy();
  });

  it('xuất bản có hỏi, tự lưu phần chưa lưu; 409 thì báo tải lại', async () => {
    const { api } = setup();
    await open();
    type(SUBMIT, 'Send');
    click('Xuất bản');
    await answer('Giữ nguyên');
    expect(api.saveForm).not.toHaveBeenCalled();
    vi.mocked(api.form).mockResolvedValue(detail({ version: 2, rev: 0, draft: true, texts: { 'common.submit': 'Send' } }));
    click('Xuất bản');
    await answer('Xuất bản');
    await screen.findByText(/^Đã xuất bản/);
    expect(api.publishForm).toHaveBeenCalledWith('choose.matrix', expect.objectContaining({ version: 2 }));
    vi.mocked(api.saveForm).mockRejectedValueOnce(new ApiError(409, 'conflict'));
    type(SUBMIT, 'Go');
    click('Lưu nháp');
    await screen.findByText(/sửa ở nơi khác/);
    expect(screen.getByDisplayValue('Go')).toBeTruthy();
    expect(button('Tải lại')).toBeTruthy();
  });

  it('tham số, cấu trúc chỉ xem, mã đang dùng mở được trình soạn', async () => {
    const { onOpenTask } = setup();
    await open();
    click('Tham số');
    type(/^Thời gian chuyển card/, '5');
    expect(screen.getByText(/ngoài giới hạn/)).toBeTruthy();
    type(/^Thời gian chuyển card/, '900');
    expect(screen.getByText('Mặc định: 650')).toBeTruthy();
    click(/^Về mặc định: Thời gian chuyển card/);
    expect(screen.queryByText('Mặc định: 650')).toBeNull();
    click('Cấu trúc');
    expect(screen.getByText(/muốn đổi phải sửa mã/)).toBeTruthy();
    click('Mã đang dùng');
    click('Soạn 60113');
    expect(onOpenTask).toHaveBeenCalledWith('t1');
  });

  it('xem trước gửi kèm chữ đang soạn', async () => {
    const { api } = setup();
    await open();
    type(SUBMIT, 'Send');
    await waitFor(() => expect(api.preview).toHaveBeenLastCalledWith(doc, null, { do: 'open' }, { texts: { 'common.submit': 'Send' }, params: {} }));
  });
});

describe('Nội dung phụ', () => {
  const tasks = [
    { id: 't1', code: '60146', title: 'Ask', extras: [{ kind: 'answers' as const, rows: [{ label: 'What is his name?', values: ['Nam'] }, { label: 'How old is he?', values: ['Twelve'] }] }] },
    { id: 't2', code: '60124', title: 'Sounds', extras: [{ kind: 'sounds' as const, rows: [{ label: '/ɑː/', values: ['class'] }] }] },
  ];
  it('lọc theo loại và chữ; khớp tên bài thì giữ mọi dòng', () => {
    expect(filterExtras(tasks, 'sounds', '').map((t) => t.code)).toEqual(['60124']);
    expect(filterExtras(tasks, '', 'twelve')[0]?.extras[0]?.rows).toHaveLength(1);
    expect(filterExtras(tasks, '', '60146')[0]?.extras[0]?.rows).toHaveLength(2);
    expect(filterExtras(tasks, '', 'không có')).toEqual([]);
  });
  it('mở bài trong Kho Task', async () => {
    const onOpenTask = vi.fn();
    render(<ExtrasPage api={asApi({ extras: vi.fn().mockResolvedValue({ tasks }) })} onOpenTask={onOpenTask} />);
    await screen.findByText('60146 · Ask');
    type(/^Tìm mã/, 'class');
    expect(screen.queryByText('60146 · Ask')).toBeNull();
    click('Soạn 60124');
    expect(onOpenTask).toHaveBeenCalledWith('t2');
  });
});

describe('Cấu hình', () => {
  const view: SettingsView = {
    services: { value: { ai: 'simulated', zalo: 'simulated' }, savedAt: null },
    limits: { value: { aiPerTask: 30, aiPerDay: 100, audioSecondsPerDay: 900 }, savedAt: 5 },
    chat: { value: {}, savedAt: null },
    parent: { value: {}, savedAt: null },
    sources: ['simulated', 'off'],
  };
  const setup = async (over: Partial<Record<keyof Api, unknown>> = {}) => {
    const api = asApi({ settings: vi.fn().mockResolvedValue(view), saveSetting: ok(), ...over });
    render(<At>{(nav) => <SettingsPage api={api} guard={guard()} nav={nav} />}</At>);
    await screen.findByText('Nguồn dịch vụ');
    return api;
  };

  it('tắt dịch vụ có hỏi; hạn mức sai thì khóa lưu', async () => {
    const api = await setup();
    expect(button('Lưu nguồn dịch vụ').disabled).toBe(true);
    type('AI xét bài mở', 'off');
    click('Lưu nguồn dịch vụ');
    await answer('Giữ nguyên');
    expect(api.saveSetting).not.toHaveBeenCalled();
    click('Lưu nguồn dịch vụ');
    await answer('Tắt dịch vụ');
    await screen.findByText(/Đã lưu nguồn dịch vụ/);
    expect(api.saveSetting).toHaveBeenCalledWith('services', null, { ai: 'off', zalo: 'simulated' });
    type('Lượt AI một mã', '-1');
    expect(button('Lưu hạn mức').disabled).toBe(true);
    type('Lượt AI một mã', '10');
    click('Lưu hạn mức');
    await screen.findByText(/Đã lưu hạn mức/);
    expect(api.saveSetting).toHaveBeenLastCalledWith('limits', 5, { aiPerTask: 10, aiPerDay: 100, audioSecondsPerDay: 900 });
  });

  it('câu Coach: đổi phần khác rồi quay lại vẫn còn chữ đang sửa; 409 thì tải bản mới, giữ chữ', async () => {
    const api = await setup({ saveSetting: vi.fn().mockRejectedValueOnce(new ApiError(409, 'conflict')).mockResolvedValue({ ok: true }) });
    click('Câu Coach chung');
    type(/^Lời chào khi mở App/, 'Welcome');
    expect(screen.getByText(/Thiếu \{name\}/)).toBeTruthy();
    expect(button('Lưu câu Coach').disabled).toBe(true);
    type(/^Lời chào khi mở App/, 'Welcome {name}');
    click('Tin Zalo');
    click('Câu Coach chung');
    click('Lưu câu Coach');
    await screen.findByText(/đổi ở nơi khác/);
    expect(api.settings).toHaveBeenCalledTimes(2);
    click('Lưu câu Coach');
    await screen.findByText(/^Đã lưu\. Học sinh/);
    expect(api.saveSetting).toHaveBeenLastCalledWith('chat', null, { 'chat.hello': 'Welcome {name}' });
  });

  it('tin Zalo: tin mẫu đổi theo; bỏ thay đổi', async () => {
    await setup();
    click('Tin Zalo');
    type(/^Ô Điểm nổi bật khi có phần làm tốt/, 'Giỏi: {skills}');
    expect(within(screen.getByRole('group', { name: 'Tin mẫu' })).getByText('Giỏi: chọn đáp án đúng')).toBeTruthy();
    click('Bỏ thay đổi');
    expect(screen.getByText('Làm tốt: chọn đáp án đúng')).toBeTruthy();
  });
});

describe('Giám sát', () => {
  const summary: MonitorSummary = {
    problems: 1,
    zalo: { queued: 2, sent: 3, failed: 0, cancelled: 0 },
    zaloSource: 'simulated',
    zaloLate: 2,
    services: [{ service: 'ai', calls: 10, failed: 1 }],
    recordings: { total: 4, soon: 1, overdue: 0 },
  };
  const problem = { id: 'p1', username: 'an', text: 'Nút hỏng', code: '60113', version: '0.5.3', createdAt: 1000, doneAt: null };
  const setup = () => {
    const page = (rows: unknown[], next: string | null = null) => vi.fn().mockResolvedValue({ rows, next });
    const api = asApi({
      monitor: vi.fn().mockResolvedValue(summary),
      problems: page([problem]),
      setProblemDone: ok(),
      zaloLog: vi
        .fn()
        .mockResolvedValueOnce({ rows: [{ id: 'z1', username: 'an', lesson: '60110', status: 'queued', attempts: 1, nextAt: 2000, error: 'down', source: null, createdAt: 1000, sentAt: null }], next: '1000.z1' })
        .mockResolvedValue({ rows: [{ id: 'z2', username: 'binh', lesson: null, status: 'sent', attempts: 1, nextAt: 0, error: null, source: 'simulated', createdAt: 900, sentAt: 950 }], next: null }),
      aiLog: page([{ id: 'a1', service: 'ai', status: 'timeout', model: null, latencyMs: 20_000, createdAt: 1000 }]),
      dueRecordings: vi.fn().mockResolvedValue({ total: 0, rows: [] }),
      auditLog: page([{ id: 'u1', action: 'task.publish', actor: 'quantri', target: null, detail: { code: '60113' }, createdAt: 1000 }]),
    });
    const onOpenCode = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
    render(<At>{(nav) => <MonitorPage api={api} nav={nav} onOpenCode={onOpenCode} />}</At>);
    return Object.assign(api, { onOpenCode });
  };

  it('số liệu chung, cảnh báo việc chạy theo giờ; đánh dấu báo lỗi rồi tải lại', async () => {
    const api = setup();
    expect(await screen.findByText(/2 tin Zalo chờ quá 2 giờ/)).toBeTruthy();
    await screen.findByText('Nút hỏng');
    click('Mở bài 60113');
    await screen.findByText(/Không còn bài nào mang mã 60113/);
    expect(api.onOpenCode).toHaveBeenCalledWith('60113');
    click(/^Đánh dấu đã xử lý: báo lỗi của an/);
    await screen.findByText('Đã đánh dấu xử lý.');
    expect(api.setProblemDone).toHaveBeenCalledWith('p1', true);
    expect(api.monitor).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByLabelText('Hiện cả báo lỗi đã xử lý'));
    await waitFor(() => expect(api.problems).toHaveBeenLastCalledWith(true, null));
  });

  it('Zalo: xem thêm nối trang; dịch vụ, ghi âm, nhật ký', async () => {
    const api = setup();
    click('Tin Zalo');
    await screen.findByText('Không kết nối được');
    click('Xem thêm');
    await screen.findByText('Đã gửi (Giả lập)');
    expect(screen.getByText('60110')).toBeTruthy();
    expect(api.zaloLog).toHaveBeenLastCalledWith('', '1000.z1');
    expect(screen.queryByRole('button', { name: 'Xem thêm' })).toBeNull();
    click('AI và giọng nói');
    expect(await screen.findByText('20.0 giây')).toBeTruthy();
    click('Ghi âm');
    expect(await screen.findByText('Không có bản ghi âm nào sắp hết hạn.')).toBeTruthy();
    click('Nhật ký thao tác');
    expect(await screen.findByText('Xuất bản bài')).toBeTruthy();
    type('Nhóm thao tác', 'task');
    await waitFor(() => expect(api.auditLog).toHaveBeenLastCalledWith('task', null));
  });
});
