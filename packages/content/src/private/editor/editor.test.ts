import { describe, expect, it } from 'vitest';
import { FIXTURES } from '../../../test/fixtures';
import { FORM_IDS } from '../../public/formDef';
import { checkTask } from '../check';
import { TaskDoc } from '../task';
import { approveAll, correctionSlots, emptySlots, phraseTests, putCorrections } from './authored';
import { coverageOf, fieldPaths, hasData } from './coverage';
import { FORM_EDITORS, newTask } from './index';
import { getPath, setPath } from './path';

describe('đường dẫn', () => {
  it('ghi không đổi đối tượng cũ; bỏ trường thì bỏ luôn đối tượng rỗng', () => {
    const o = { a: { b: 1 }, c: 2 };
    expect(setPath(o, 'a.b', 3)).toEqual({ a: { b: 3 }, c: 2 });
    expect(o.a.b).toBe(1);
    expect(setPath(o, 'a.b', undefined)).toEqual({ c: 2 });
    expect(setPath({}, 'link.from', '60111')).toEqual({ link: { from: '60111' } });
    expect(getPath(o, 'a.b')).toBe(1);
    expect(getPath(o, 'x.y')).toBeUndefined();
  });
});

describe.each(FORM_IDS)('trình soạn %s', (form) => {
  it('khung bài mới lưu nháp được nhưng chưa xuất bản được', () => {
    const r = checkTask(newTask(form, '99811'), { target: 'dev' });
    expect(r.issues.filter((i) => i.level === 'error')).toEqual([]);
    expect(r.valid).toBe(true);
    expect(r.publishable).toBe(false);
    expect(r.issues.some((i) => /chỗ chưa nhập/.test(i.message))).toBe(true);
  });

  it('mọi trường của lược đồ đều có ô, trừ ngoại lệ đã chốt', () => {
    expect(coverageOf(form).filter((r) => !r.kind && !r.exempt).map((r) => r.path)).toEqual([]);
  });

  it('không có ô nào trỏ tới trường lược đồ không có', () => {
    const known = coverageOf(form).map((r) => r.path);
    const cells = fieldPaths(FORM_EDITORS[form].fields, 'body').map((c) => c.path);
    expect(cells.filter((c) => !known.some((k) => k === c || k.startsWith(`${c}.`) || k.startsWith(`${c}[]`)))).toEqual([]);
  });
});

describe('bảng phủ', () => {
  it('nhận ra trường có dữ liệu, kể cả trong mảng', () => {
    const d = { body: { items: [{ h: [] }, { h: ['x'] }], optional: false, note: '' } };
    expect(hasData(d, 'body.items[].h')).toBe(true);
    expect(hasData(d, 'body.items[].key')).toBe(false);
    expect(hasData(d, 'body.note')).toBe(false);
    expect(hasData(d, 'body.optional')).toBe(true);
  });
});

describe('lời sửa và từ khóa', () => {
  const doc = TaskDoc.parse(FIXTURES['open.write']);
  const none = putCorrections(doc, correctionSlots(doc).map((s) => ({ path: s.path, value: { en: '', vi: '', status: 'edited' as const } })));

  it('chỉ ô trống mới cần sinh; ghi vào đúng khung, không đổi bản cũ', () => {
    expect(emptySlots(none)).toHaveLength(correctionSlots(doc).length);
    const [first] = correctionSlots(doc);
    const next = putCorrections(none, [{ path: first?.path ?? '', value: { en: 'E', vi: 'V', status: 'ai_draft' } }]);
    expect(correctionSlots(next)[0]?.value).toEqual({ en: 'E', vi: 'V', status: 'ai_draft' });
    expect(emptySlots(next)).toHaveLength(emptySlots(none).length - 1);
    expect(checkTask(next, { target: 'staging' }).issues.map((i) => i.message)).toContain('Lời sửa còn là AI nháp, cần duyệt.');
    const sample = putCorrections(none, [{ path: first?.path ?? '', value: { en: 'Try: …', vi: 'V', status: 'approved' } }]);
    expect(checkTask(sample, { target: 'dev' }).issues.map((i) => i.message)).toContain('Lời sửa còn dấu "…", cần viết lại.');
    expect(correctionSlots(approveAll(next))[0]?.value?.status).toBe('approved');
  });

  it('dạng có từ khóa cho danh sách điều kiện để thử câu; dạng khác thì rỗng', () => {
    for (const form of ['open.write', 'open.para', 'open.dialog', 'open.ask'] as const) expect(phraseTests(TaskDoc.parse(FIXTURES[form])).length).toBeGreaterThan(0);
    expect(phraseTests(TaskDoc.parse(FIXTURES['choose.bank']))).toEqual([]);
    expect(correctionSlots(TaskDoc.parse(FIXTURES['choose.bank']))).toEqual([]);
    expect(correctionSlots(TaskDoc.parse(FIXTURES['open.para'])).length).toBeGreaterThan(0);
    expect(correctionSlots(TaskDoc.parse(FIXTURES['open.form'])).length).toBeGreaterThan(0);
  });
});

describe('audio trước khi xuất bản', () => {
  const doc = TaskDoc.parse(FIXTURES['choose.matrix']);
  const withAudio = (segments: unknown[]) => checkTask(setPath(doc, 'body.audio', { segments })).issues.map((i) => i.message);
  it('phải chia đoạn, mốc xuôi chiều, có chữ từng đoạn', () => {
    expect(withAudio([])).toEqual(['Audio chưa chia đoạn.']);
    expect(withAudio([{ label: '1', start: 3, end: 3, script: 'x' }])).toEqual(['Đoạn 1: mốc kết thúc phải sau mốc bắt đầu.']);
    expect(withAudio([{ label: '1', start: 0, end: 3 }])).toEqual(['Đoạn 1 chưa có chữ (script).']);
  });
});
