// @vitest-environment happy-dom
// Kho Task và trình soạn (Spec 13.1b, 13.1c): 14 dạng mở được, không sửa thì giữ nguyên bài, từng loại ô, nháp, xuất bản, tạo bài.
import { FORM_IDS } from '@gsec/content';
import { TaskDoc, newTask, type Issue, type Library, type TaskDetail, type TaskRow } from '@gsec/content/private';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, type Api } from './app/apiClient';
import { At, answer, choose } from './app/testing';
import { AskProvider } from './app/ask';
import { setOverride } from './tasks/editor/Overrides';
import { EditorForm } from './tasks/editor/EditorForm';
import { freeTaskNo } from './tasks/editor/NewTask';
import { packChips } from './tasks/editor/fields/Chips';
import { move, nextLabel, renameKey } from './tasks/editor/fields/tables';
import { Tasks } from './tasks/Tasks';
import { NO_FILTER, filterRows } from './tasks/library';

afterEach(cleanup);

const docs = Object.values(import.meta.glob('../../../content/**/*.json', { eager: true, import: 'default' })).map((d) => TaskDoc.parse(d));
const docOf = (code: string) => docs.find((d) => d.code === code) as TaskDoc;

const row = (over: Partial<TaskRow>): TaskRow => ({ id: 't1', code: '60113', title: 'School things', formId: 'choose.matrix', status: 'published', archived: false, optional: false, version: 1, draft: false, provisional: false, needsReview: false, issues: [], ...over });
const lib: Library = {
  tasks: [row({}), row({ id: 't2', code: '60121', title: 'Words', formId: 'choose.bank', status: 'draft', draft: true }), row({ id: 't3', code: '70211', title: 'Khối 7', archived: true, status: 'draft' })],
  units: [{ grade: 6, unit: 1, name: 'My New School', aiNotes: null }],
  lessons: [],
};
const detailOf = (doc: TaskDoc, over: Partial<TaskDetail> = {}): TaskDetail => ({ id: 't1', status: 'published', archived: false, updatedAt: 100, version: 1, draft: false, liveVersion: 1, needsReview: false, target: 'dev', doc, texts: { 'common.submit': 'Submit' }, params: { stepMs: 650, nudgeMs: 2600, viFromTry: 2, display: 'table' }, partners: [], ...over });

function fakeApi(over: Partial<Api> = {}): Api {
  const ok = () => vi.fn().mockResolvedValue({ ok: true });
  return {
    tasks: vi.fn().mockResolvedValue(lib),
    task: vi.fn().mockResolvedValue(detailOf(docOf('60113'))),
    preview: vi.fn().mockReturnValue(new Promise(() => undefined)),
    createTask: vi.fn().mockResolvedValue({ id: 't9' }),
    saveDraft: ok(), publish: ok(), publishWith: ok(), unpublish: ok(), reviewed: ok(), setArchived: ok(), removeTask: ok(), changeCode: ok(), setUnit: ok(), setLesson: ok(),
    uploadAudio: vi.fn().mockResolvedValue({ file: 'a.mp3' }),
    audio: vi.fn().mockResolvedValue(new Blob(['x'])),
    tryPhrases: vi.fn().mockResolvedValue({ hits: [] }),
    suggestCorrections: vi.fn().mockResolvedValue({ corrections: [] }),
    ...over,
  } as unknown as Api;
}

/** Biểu mẫu có trạng thái như trang thật; `seen` nhận bài sau mỗi lần sửa. */
function Form({ start, api = fakeApi(), seen, issues = [], taskId = 't1' }: { start: TaskDoc; api?: Api; seen: (d: TaskDoc) => void; issues?: Issue[]; taskId?: string | null }) {
  const [doc, setDoc] = useState(start);
  const detail = taskId ? detailOf(start, { id: taskId }) : null;
  return (
    <AskProvider>
      <EditorForm
        api={api}
        doc={doc}
        onDoc={(d) => {
          seen(d);
          setDoc(d);
        }}
        issues={issues}
        detail={detail}
        rows={lib.tasks}
        base={detail ?? { texts: {}, params: {} }}
        links={null}
      />
    </AskProvider>
  );
}
const type = (label: string | RegExp, value: string, at = 0) => fireEvent.change(screen.getAllByLabelText(label)[at] as HTMLElement, { target: { value } });
const click = (name: string | RegExp, at = 0) => fireEvent.click(screen.getAllByRole('button', { name })[at] as HTMLElement);
const addChip = (label: string, value: string, at = 0) => {
  const box = screen.getAllByLabelText(`Thêm vào ${label}`)[at] as HTMLElement;
  fireEvent.change(box, { target: { value } });
  fireEvent.keyDown(box, { key: 'Enter' });
};

describe('hàm nhỏ', () => {
  it('chip: đủ số tối thiểu, bỏ trường khi trống', () => {
    expect(packChips([], 2)).toEqual(['…', '…']);
    expect(packChips(['a'], 2)).toEqual(['a', '…']);
    expect(packChips([], 0, true)).toBeUndefined();
    expect(packChips(['a', 'b', 'c'], 2)).toEqual(['a', 'b', 'c']);
  });
  it('đổi chỗ, đổi tên khóa, nhãn kế tiếp, số Task trống', () => {
    expect(move(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(Object.keys(renameKey({ a: 1, b: 2 }, 'a', 'z'))).toEqual(['z', 'b']);
    expect([nextLabel(['a', 'b']), nextLabel(['1', '2']), nextLabel(['a', 'c'])]).toEqual(['c', '3', 'b']);
    expect(freeTaskNo([{ code: '60111' }, { code: '60112' }], { grade: 6, unit: 1, lesson: 1 })).toBe(3);
  });
  it('ghi đè chữ: bỏ mục cuối thì bỏ luôn overrides', () => {
    const d = setOverride(docOf('60113'), 'texts', 'common.submit', 'Gửi');
    expect(d.overrides).toEqual({ texts: { 'common.submit': 'Gửi' } });
    expect(setOverride(d, 'texts', 'common.submit', undefined)).toEqual(docOf('60113'));
  });
  it('lọc Kho Task: mặc định giấu bài ẩn; theo khối, Unit, chữ', () => {
    const codes = (f: object) => filterRows(lib.tasks, { ...NO_FILTER, ...f }).map((r) => r.code);
    expect(codes({})).toEqual(['60113', '60121']);
    expect(codes({ archived: true, grade: '7' })).toEqual(['70211']);
    expect(codes({ unit: '1', text: 'word' })).toEqual(['60121']);
    expect(codes({ todo: true })).toEqual(['60121']);
  });
});

describe('mở trình soạn', () => {
  it('47 mã: mở ra không tự sửa gì', () => {
    for (const doc of docs) {
      const seen = vi.fn();
      const { unmount } = render(<Form start={doc} seen={seen} />);
      expect(screen.getAllByDisplayValue(doc.title).length).toBeGreaterThan(0);
      expect(seen, doc.code).not.toHaveBeenCalled();
      unmount();
    }
  });
  it.each(FORM_IDS)('khung bài mới %s mở được', (form) => {
    render(<Form start={newTask(form, '99811')} seen={vi.fn()} taskId={null} />);
    expect(screen.getAllByPlaceholderText('Chưa nhập').length).toBeGreaterThan(0);
  });
});

describe('từng loại ô', () => {
  it('chữ bắt buộc để trống lưu "…"; đáp án chọn từ nhãn cột; thêm, đổi chỗ, xóa câu thì câu đầy đủ đi theo', () => {
    const seen = vi.fn();
    const doc = docOf('60113') as Extract<TaskDoc, { form: 'choose.matrix' }>;
    render(<Form start={doc} seen={seen} />);
    const last = () => seen.mock.lastCall?.[0] as typeof doc;
    type('Tên bài', '');
    expect(last().title).toBe('…');
    type('Đáp án', doc.body.labels[1] as string);
    expect(last().body.items[0]?.key).toBe(doc.body.labels[1]);
    click('Đưa câu 1 xuống');
    expect(last().body.fullLines.slice(0, 2)).toEqual([doc.body.fullLines[1], doc.body.fullLines[0]]);
    click('+ Câu');
    expect(last().body.items).toHaveLength(doc.body.items.length + 1);
    expect(last().body.fullLines.at(-1)).toBe('…');
    click('Xóa câu 1');
    expect(last().body.fullLines[0]).toBe(doc.body.fullLines[0]);
  });

  it('chip: thêm, sửa tại chỗ, bỏ; gợi ý 3 bậc; bật tắt không bắt buộc', () => {
    const seen = vi.fn();
    const doc = docOf('60133') as Extract<TaskDoc, { form: 'short.sentence' }>;
    render(<Form start={doc} seen={seen} />);
    const last = () => seen.mock.lastCall?.[0] as typeof doc;
    const first = doc.body.items[0]?.accept as string[];
    addChip('Đáp án chấp nhận', 'Another way.');
    expect(last().body.items[0]?.accept).toEqual([...first, 'Another way.']);
    fireEvent.click(screen.getByRole('button', { name: 'Another way.' }));
    fireEvent.change(screen.getByLabelText('Sửa "Another way."'), { target: { value: 'Better way.' } });
    fireEvent.keyDown(screen.getByLabelText('Sửa "Another way."'), { key: 'Enter' });
    expect(last().body.items[0]?.accept.at(-1)).toBe('Better way.');
    click('Bỏ "Better way."');
    expect(last().body.items[0]?.accept).toEqual(first);
    type('Bậc 1 (tiếng Anh)', 'Look again.');
    expect(last().body.items[0]?.h?.[0]).toBe('Look again.');
    const flag = screen.getByLabelText(/Không bắt buộc/);
    fireEvent.click(flag);
    expect(last().optional).toBe(true);
    fireEvent.click(flag);
    expect('optional' in last()).toBe(false);
  });

  it('dãy câu: đổi chỗ là đổi đáp án; đổi tên nhãn sửa mọi nơi; thêm, xóa', () => {
    const seen = vi.fn();
    const doc = docOf('60164') as Extract<TaskDoc, { form: 'order.label' }>;
    render(<Form start={doc} seen={seen} />);
    const g = () => (seen.mock.lastCall?.[0] as typeof doc).body.groups[0];
    const key = doc.body.groups[0]?.key as string[];
    click(`Đưa câu ${key[1]} xuống`);
    expect(g()?.key.slice(1, 3)).toEqual([key[2], key[1]]);
    const name = screen.getAllByLabelText('Nhãn')[0] as HTMLElement;
    fireEvent.change(name, { target: { value: 'z' } });
    fireEvent.blur(name);
    expect(g()?.labels).toContain('z');
    expect(g()?.key[0]).toBe('z');
    expect(g()?.sentences.z).toBe(doc.body.groups[0]?.sentences[key[0] as string]);
    click('+ Câu', 0);
    expect(g()?.labels).toHaveLength(key.length + 1);
    click('Xóa câu z');
    expect(g()?.sentences.z).toBeUndefined();
  });

  it('chỗ trống khớp số danh sách; bảng mẹo; lời sửa gõ là "Đã sửa tay", duyệt từng lời và duyệt tất cả', () => {
    const seen = vi.fn();
    const { unmount } = render(<Form start={docOf('60131')} seen={seen} />);
    const before = (docOf('60131').body as { items: { blanks: number }[] }).items[0]?.blanks as number;
    click('+ Chỗ trống');
    expect((seen.mock.lastCall?.[0] as TaskDoc).body).toMatchObject({ items: { 0: { blanks: before + 1 } } });
    unmount();

    const two = render(<Form start={docOf('60124')} seen={seen} />);
    type('Từ mới', 'library');
    fireEvent.keyDown(screen.getByLabelText('Từ mới'), { key: 'Enter' });
    expect((seen.mock.lastCall?.[0].body as { tips: object }).tips).toHaveProperty('library', '…');
    two.unmount();

    render(<Form start={docOf('60165')} seen={seen} />);
    const status = () => (seen.mock.lastCall?.[0].body as { criteria: { correction: { status: string } }[] }).criteria.map((c) => c.correction.status);
    click('Duyệt lời này');
    expect(status()).toEqual(['approved', 'ai_draft', 'ai_draft']);
    type('Tiếng Anh (gợi ý bậc 2)', 'Say where it is.', 1);
    expect(status()).toEqual(['approved', 'edited', 'ai_draft']);
    click(/^Duyệt tất cả/);
    expect(status()).toEqual(['approved', 'edited', 'approved']);
  });

  it('sinh lời sửa chỉ điền ô trống; thử câu hiện cụm khớp', async () => {
    const seen = vi.fn();
    const base = docOf('60165') as Extract<TaskDoc, { form: 'open.para' }>;
    const { correction: _gone, ...bare } = base.body.criteria[0] as NonNullable<(typeof base.body.criteria)[0]>;
    const doc = { ...base, body: { ...base.body, criteria: [bare, ...base.body.criteria.slice(1)] } } as TaskDoc;
    const api = fakeApi({ suggestCorrections: vi.fn().mockResolvedValue({ corrections: [{ en: 'E', vi: 'V' }] }), tryPhrases: vi.fn().mockResolvedValue({ hits: ['school', null, 'it has', null, null] }) });
    render(<Form start={doc} api={api} seen={seen} />);
    click('Sinh lời sửa (1 ô trống)');
    await waitFor(() => expect(seen).toHaveBeenCalled());
    const criteria = (seen.mock.lastCall?.[0].body as typeof base.body).criteria;
    expect(criteria[0]?.correction).toEqual({ en: 'E', vi: 'V', status: 'ai_draft' });
    expect(criteria[1]).toEqual(base.body.criteria[1]);
    type('Câu của học sinh', 'My school has a library.');
    expect(await screen.findByText(/khớp "school" · không khớp/)).toBeTruthy();
  });

  it('audio: tải tệp giữ script; bài đang tạo chưa tải được; tệp sai loại báo rõ; bỏ audio có hỏi', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const seen = vi.fn();
    const doc = docOf('60111') as Extract<TaskDoc, { form: 'choose.matrix' }>;
    const api = fakeApi({ uploadAudio: vi.fn().mockRejectedValueOnce(new ApiError(400, 'invalid')).mockResolvedValue({ file: 'a.mp3' }) });
    const { unmount } = render(<Form start={doc} api={api} seen={seen} />);
    const last = () => (seen.mock.lastCall?.[0] as typeof doc).body.audio;
    type(/^Nguồn audio/, 'file');
    const input = screen.getByLabelText(/^Tệp MP3/);
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.txt')] } });
    expect(await screen.findByText(/Chỉ nhận tệp MP3/)).toBeTruthy();
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.mp3')] } });
    await waitFor(() => expect(last()?.file).toBe('a.mp3'));
    expect(last()?.segments).toEqual(doc.body.audio?.segments);
    expect(await screen.findByLabelText('Nghe tệp audio của bài')).toBeTruthy();
    type(/^Nguồn audio/, '');
    await answer('Bỏ audio');
    await waitFor(() => expect(last()).toBeUndefined());
    unmount();
    render(<Form start={doc} seen={seen} taskId={null} />);
    type(/^Nguồn audio/, 'file');
    expect((screen.getByLabelText(/^Tệp MP3/) as HTMLInputElement).disabled).toBe(true);
  });

  it('chữ riêng: ghi đè, tìm, về theo Task Form; lỗi kiểm hiện ngay dưới ô', () => {
    const seen = vi.fn();
    render(<Form start={docOf('60113')} seen={seen} issues={[{ level: 'block', path: 'body.items.0.key', message: 'Câu 1 chưa có đáp án.' }]} />);
    expect(screen.getByText('Câu 1 chưa có đáp án.')).toBeTruthy();
    click('Sửa riêng: Hình thức');
    expect((seen.mock.lastCall?.[0] as TaskDoc).overrides).toEqual({ params: { display: 'table' } });
    click('Về theo Task Form: Hình thức');
    expect((seen.mock.lastCall?.[0] as TaskDoc).overrides).toBeUndefined();
  });
});

describe('Kho Task và trang soạn', () => {
  const show = (api: Api) => render(<At>{(nav) => <Tasks api={api} guard={{ current: null }} nav={nav} />}</At>);

  it('lưu nháp rồi xuất bản; xuất bản tự lưu phần chưa lưu; 409 thì báo tải lại', async () => {
    const api = fakeApi();
    show(api);
    fireEvent.click(await screen.findByRole('button', { name: 'Soạn 60113' }));
    await screen.findByRole('heading', { name: /60113/ });
    expect((screen.getByRole('button', { name: 'Lưu nháp' }) as HTMLButtonElement).disabled).toBe(true);
    type('Tên bài', 'Tên khác');
    click('Lưu nháp');
    await screen.findByText(/Đã lưu nháp/);
    expect(api.saveDraft).toHaveBeenCalledWith('t1', 100, expect.objectContaining({ title: 'Tên khác' }));
    type('Tên bài', 'Tên nữa');
    click('Xuất bản');
    await screen.findByText(/^Đã xuất bản/);
    expect(api.saveDraft).toHaveBeenCalledTimes(2);
    expect(api.publish).toHaveBeenCalledWith('t1');
    vi.mocked(api.saveDraft).mockRejectedValueOnce(new ApiError(409, 'conflict'));
    type('Tên bài', 'Trùng');
    click('Lưu nháp');
    await screen.findByText(/sửa ở nơi khác/);
    expect(screen.getByDisplayValue('Trùng')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tải lại' })).toBeTruthy();
  });

  it('rời trang khi chưa lưu thì hỏi', async () => {
    show(fakeApi());
    fireEvent.click(await screen.findByRole('button', { name: 'Soạn 60113' }));
    await screen.findByRole('heading', { name: /60113/ });
    type('Tên bài', 'Sửa dở');
    click('← Kho Task');
    await answer('Ở lại');
    expect(screen.getByDisplayValue('Sửa dở')).toBeTruthy();
    click('← Kho Task');
    await answer('Bỏ thay đổi');
    await screen.findByRole('heading', { name: /^Kho Task/ });
  });

  it('cặp liên kết: xuất bản cả cặp, đã rà lại, mở mã kia', async () => {
    const partner = { role: 'source' as const, id: 't2', code: '60115', title: 'x', status: 'draft' as const, version: 2, draft: true, needsReview: false, linksBack: false };
    const api = fakeApi({ task: vi.fn().mockResolvedValue(detailOf(docOf('60116'), { needsReview: true, partners: [partner] })) });
    show(api);
    fireEvent.click(await screen.findByRole('button', { name: 'Soạn 60113' }));
    await screen.findByText(/chưa khai liên kết ngược lại/);
    click('Đã rà lại');
    await screen.findByText('Đã ghi nhận rà lại.');
    click('Xuất bản cả cặp với 60115');
    await screen.findByText('Đã xuất bản cả cặp với 60115.');
    expect(api.publishWith).toHaveBeenCalledWith('t1', 't2');
  });

  it('quản lý bài: đổi Task ID (trùng thì báo), ẩn, xóa bị chặn nêu lý do, xóa được thì về Kho Task', async () => {
    const api = fakeApi({
      changeCode: vi.fn().mockRejectedValueOnce(new ApiError(409, 'conflict')).mockResolvedValue({ ok: true }),
      removeTask: vi.fn().mockRejectedValueOnce(new ApiError(409, 'conflict', { issues: ['Đã có 3 lượt làm của học sinh: chỉ ẩn được.'] })).mockResolvedValue({ ok: true }),
    });
    show(api);
    fireEvent.click(await screen.findByRole('button', { name: 'Soạn 60113' }));
    await screen.findByRole('heading', { name: /60113/ });
    type('Task ID mới', '60119');
    expect(screen.getByText('Khối 6 · Unit 1 · Lesson 1 · Task 9')).toBeTruthy();
    click('Đổi Task ID');
    await answer('Đổi Task ID');
    await screen.findByText(/đã có bài mang mã 60119/);
    click('Đổi Task ID');
    await answer('Đổi Task ID');
    await screen.findByText('Đã đổi 60113 thành 60119.');
    click('Ẩn bài');
    await answer('Ẩn bài');
    await screen.findByText('Đã ẩn bài.');
    click('Xóa hẳn');
    // Chưa gõ lại mã thì nút trong hộp khóa.
    await answer('Xóa hẳn');
    expect(api.removeTask).not.toHaveBeenCalled();
    await answer('Xóa hẳn', '60113');
    await screen.findByText(/Đã có 3 lượt làm/);
    click('Xóa hẳn');
    await answer('Xóa hẳn', '60113');
    await screen.findByRole('heading', { name: /^Kho Task/ });
  });

  it('tạo bài: gợi ý số Task trống, trùng mã thì khóa, đổi dạng, lưu nháp rồi mở trình soạn', async () => {
    const api = fakeApi();
    show(api);
    fireEvent.click(await screen.findByRole('button', { name: '+ Task' }));
    await screen.findByText(/Task ID: 60111/);
    type('Task', '3');
    expect(screen.getByText('Đã có bài mang mã 60113.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Lưu nháp' }) as HTMLButtonElement).disabled).toBe(true);
    type('Task', '4');
    type('Tên bài', 'Bài mới');
    type('Task Form', 'open.write');
    await answer('Đổi Task Form');
    await screen.findByRole('heading', { name: 'Nội dung · Viết theo khung' });
    expect(screen.getByDisplayValue('Bài mới')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Lưu và xuất bản' }) as HTMLButtonElement).disabled).toBe(true);
    click('Lưu nháp');
    await screen.findByText('Đã tạo 60114 ở trạng thái nháp.');
    expect(api.createTask).toHaveBeenCalledWith(expect.objectContaining({ code: '60114', form: 'open.write', title: 'Bài mới' }));
    expect(api.task).toHaveBeenCalledWith('t9');
  });

  it('sửa tên Unit và Lesson: chỉ gửi phần đã đổi', async () => {
    const api = fakeApi();
    show(api);
    fireEvent.click(await screen.findByRole('button', { name: 'Sửa tên Unit 1, Lesson 2 của Khối 6' }));
    const form = within(screen.getByRole('form', { name: 'Tên Unit 1, Lesson 2' }));
    fireEvent.change(form.getByLabelText('Tên Lesson'), { target: { value: 'A closer look 1' } });
    fireEvent.click(form.getByRole('button', { name: 'Lưu tên' }));
    await screen.findByText('Đã lưu tên Unit 1, Lesson 2.');
    expect(api.setLesson).toHaveBeenCalledWith({ grade: 6, unit: 1, lesson: 2, title: 'A closer look 1' });
    expect(api.setUnit).not.toHaveBeenCalled();
  });

  it('làm nhiều bài: chỉ bài đang thấy, hỏi một lần, bài lỗi báo riêng', async () => {
    const publish = vi.fn().mockRejectedValue(new ApiError(409, 'conflict', { issues: ['Thiếu câu mẫu'] }));
    const api = fakeApi({ publish });
    show(api);
    fireEvent.click(await screen.findByLabelText('Chọn mọi bài đang thấy'));
    expect(screen.getByText('Đã chọn 2 bài')).toBeTruthy();
    click('Gỡ xuất bản (1)');
    await answer('Gỡ 1 bài');
    await screen.findByText('Đã gỡ xuất bản 1/1 bài.');
    expect(api.unpublish).toHaveBeenCalledExactlyOnceWith('t1');
    fireEvent.click(screen.getByLabelText('Chọn 60121'));
    click('Xuất bản (1)');
    await answer('Xuất bản 1 bài');
    await screen.findByText('60121: Chưa xuất bản được: Thiếu câu mẫu');
    // Đổi bộ lọc cho bài đã chọn khuất đi thì không còn gì để làm.
    fireEvent.click(screen.getByLabelText('Chọn 60121'));
    fireEvent.change(screen.getByLabelText('Tìm mã hoặc tên'), { target: { value: 'School' } });
    expect(screen.queryByRole('group', { name: 'Việc với các bài đã chọn' })).toBeNull();
  });

  it('gấp Lesson; sắp theo tên thì bỏ chia nhóm; Ctrl+S lưu nháp', async () => {
    const api = fakeApi();
    show(api);
    const fold = await screen.findByRole('button', { name: /Lesson 1$/ });
    fireEvent.click(fold);
    expect(fold.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('button', { name: 'Soạn 60113' })).toBeNull();
    fireEvent.click(fold);
    click('Tên bài');
    expect(screen.queryByRole('button', { name: /Lesson 1$/ })).toBeNull();
    expect(screen.getByRole('columnheader', { name: 'Tên bài' }).getAttribute('aria-sort')).toBe('ascending');
    click('Soạn 60113');
    await screen.findByRole('heading', { name: /60113/ });
    fireEvent.keyDown(window, { key: 's', ctrlKey: true });
    expect(api.saveDraft).not.toHaveBeenCalled();
    type('Tên bài', 'Tên khác');
    fireEvent.keyDown(window, { key: 's', ctrlKey: true });
    await screen.findByText(/Đã lưu nháp/);
  });

  it('khôi phục bài đang ẩn từ menu của dòng', async () => {
    const api = fakeApi();
    show(api);
    fireEvent.click(await screen.findByLabelText('Hiện bài đang ẩn'));
    choose('Thao tác khác với 70211', 'Khôi phục');
    await screen.findByText('70211: đã khôi phục về nháp.');
    expect(api.setArchived).toHaveBeenCalledWith('t3', false);
  });

  it('xem trước mở lại sau 400 ms, dùng chung module học sinh; chấm qua API kèm trạng thái', async () => {
    const doc = docOf('60186') as Extract<TaskDoc, { form: 'choose.noKey' }>;
    const { toPublic } = await import('@gsec/content/private');
    const { resolveFormTexts, formDef } = await import('@gsec/content');
    const preview = vi.fn().mockResolvedValue({ state: { s: 1 }, reply: { status: 'ready', task: toPublic(doc), texts: resolveFormTexts(formDef(doc.form)), params: {} } });
    show(fakeApi({ task: vi.fn().mockResolvedValue(detailOf(doc)), preview }));
    fireEvent.click(await screen.findByRole('button', { name: 'Soạn 60113' }));
    const panel = within(await screen.findByRole('complementary', { name: 'Xem trước' }));
    fireEvent.click(await panel.findByRole('button', { name: doc.body.options[0] as string }));
    fireEvent.click(panel.getByRole('button', { name: /^Save/ }));
    await waitFor(() => expect(preview).toHaveBeenLastCalledWith(doc, { s: 1 }, { do: 'save', choice: doc.body.options[0] }));
  });
});
