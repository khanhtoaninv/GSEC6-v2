import { describe, expect, it } from 'vitest';
import { FIXTURES } from '../../test/fixtures';
import { FORM_DEFS } from '../public/forms';
import { EXTRA_KINDS, extrasOf } from './extras';
import { changedTexts, checkFormLayer, checkTexts, sameLayer, trimLayer } from './formLayer';
import { PARENT_TEXTS, resolveParentTexts } from './parentTexts';
import { TaskDoc } from './task';

const layer = (texts: Record<string, string> = {}, params: Record<string, unknown> = {}) => ({ texts, params });
const messages = (...a: Parameters<typeof checkFormLayer>) => checkFormLayer(...a).map((i) => `${i.path}: ${i.message}`);

describe('lớp Task Form', () => {
  it('mặc định của mọi dạng thì hợp lệ và rút gọn thành trống', () => {
    for (const d of FORM_DEFS) {
      expect(checkFormLayer(d.id, layer({}, d.params)), d.id).toEqual([]);
      expect(trimLayer(d.id, layer({}, structuredClone(d.params) as Record<string, unknown>)), d.id).toEqual(layer());
    }
  });

  it('chỉ giữ mục khác mặc định và thuộc dạng; so sánh không phụ thuộc thứ tự khóa', () => {
    const l = layer({ 'common.submit': 'Send', 'common.tryAgain': 'Try again', 'talk.good': 'x' }, { pass: { default: 70, Line: 65, Sentence: 70, Word: 70 }, stepMs: 500, minWords: 3 });
    expect(trimLayer('repeat', l)).toEqual(layer({ 'common.submit': 'Send' }, { stepMs: 500 }));
    expect(sameLayer('repeat', l, layer({ 'common.submit': 'Send' }, { stepMs: 500 }))).toBe(true);
    expect(sameLayer('repeat', l, layer())).toBe(false);
  });

  it('chữ: thiếu biến, biến lạ, thẻ lạ, trống, khóa của dạng khác, quá dài', () => {
    expect(messages('choose.matrix', layer({ 'common.items': 'items' }))).toEqual(['texts.common.items: Thiếu {n}: App cần chỗ này để điền giá trị.']);
    expect(messages('choose.matrix', layer({ 'common.submit': 'Go {n}' }))[0]).toMatch(/Không có biến \{n\}/);
    expect(messages('choose.matrix', layer({ 'common.submit': '<i>Go' }))[0]).toMatch(/Chỉ dùng được thẻ/);
    expect(messages('choose.matrix', layer({ 'common.submit': ' ' }))[0]).toMatch(/Không để trống/);
    expect(messages('choose.matrix', layer({ 'talk.good': 'Good' }))[0]).toMatch(/không có ở đây/);
    expect(messages('choose.matrix', layer({ 'common.submit': 'x'.repeat(601) }))[0]).toMatch(/600/);
    expect(checkTexts(PARENT_TEXTS, { constructor: 'x' })).toHaveLength(1);
  });

  it('tham số: ngoài giới hạn, tham số lạ, cách nhập mở sẵn không được phép, khoảng giây ngược, thiếu ngưỡng', () => {
    expect(messages('choose.matrix', layer({}, { stepMs: 10 }))).toEqual(['params.stepMs: Giá trị không hợp lệ hoặc ngoài giới hạn.']);
    expect(messages('choose.matrix', layer({}, { pass: {} }))[0]).toMatch(/^params\.pass: Task Form này không có/);
    expect(messages('short.sentence', layer({}, { modes: ['type'] }))[0]).toMatch(/^params\.defaultMode/);
    expect(messages('short.sentence', layer({}, { modes: ['type'], defaultMode: 'type' }))).toEqual([]);
    expect(messages('open.talk', layer({}, { q2Sec: [20, 5] }))[0]).toMatch(/^params\.q2Sec/);
    expect(messages('repeat', layer({}, { pass: { Word: 80 } }))[0]).toMatch(/^params\.pass/);
  });
});

describe('chữ tin Zalo', () => {
  it('mặc định hợp lệ; ghép phần đã sửa', () => {
    expect(checkTexts(PARENT_TEXTS, Object.fromEntries(Object.entries(PARENT_TEXTS).map(([k, [t]]) => [k, t])), 100)).toEqual([]);
    expect(resolveParentTexts({ 'parent.none': 'Xong hết' })).toMatchObject({ 'parent.none': 'Xong hết', 'parent.good': 'Làm tốt: {skills}' });
    expect(changedTexts(PARENT_TEXTS, { 'parent.none': 'Đã làm hết các bài của Lesson', 'parent.good': 'Giỏi: {skills}' })).toEqual({ 'parent.good': 'Giỏi: {skills}' });
  });
});

describe('kho nội dung phụ', () => {
  it('đủ bốn loại ở các dạng có nội dung phụ; dạng khác thì trống; bỏ chỗ chưa nhập', () => {
    const of = (id: keyof typeof FIXTURES) => extrasOf(TaskDoc.parse(FIXTURES[id]));
    const kinds = new Set(FORM_DEFS.flatMap((d) => of(d.id).map((e) => e.kind)));
    expect([...kinds].sort()).toEqual(Object.keys(EXTRA_KINDS).sort());
    expect(of('choose.matrix')).toEqual([]);
    const doc = structuredClone(TaskDoc.parse(FIXTURES['open.ask'])) as Extract<TaskDoc, { form: 'open.ask' }>;
    for (const f of doc.body.fields) f.answer = '…';
    expect(extrasOf(doc).some((e) => e.kind === 'answers')).toBe(false);
  });
});
