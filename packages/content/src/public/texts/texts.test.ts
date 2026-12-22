import { describe, expect, it } from 'vitest';
import { paramsSchemaOf } from '../formDef';
import { FORM_DEFS, formDef } from '../forms';
import {
  CHAT_TEXTS,
  FORM_TEXTS,
  TEXT_GROUPS,
  defaultText,
  fillText,
  formTextKeys,
  groupOf,
  validateText,
  varsOf,
} from './catalog';
import { resolveChatTexts, resolveFormTexts, resolveParams } from './resolve';

describe('danh mục chữ', () => {
  it('có 236 khóa chữ dạng bài và 64 câu Coach chung', () => {
    expect(Object.keys(FORM_TEXTS)).toHaveLength(236);
    expect(Object.keys(CHAT_TEXTS)).toHaveLength(64);
  });
  it('mọi chữ mặc định tự hợp lệ', () => {
    for (const [key, [text]] of [...Object.entries(FORM_TEXTS), ...Object.entries(CHAT_TEXTS)]) {
      expect(validateText(key, text)).toEqual([]);
    }
  });
  it('mọi chữ dạng bài có ghi chú nơi hiện', () => {
    for (const [, [, note]] of Object.entries(FORM_TEXTS)) expect(note.length).toBeGreaterThan(0);
  });
  it('mọi khóa thuộc một nhóm đã khai báo', () => {
    for (const key of Object.keys(FORM_TEXTS)) expect(Object.keys(TEXT_GROUPS)).toContain(groupOf(key));
  });
  it('số khóa chữ của mỗi Task Form khớp danh mục', () => {
    const counts = Object.fromEntries(FORM_DEFS.map((d) => [d.id, formTextKeys(d.textGroups).length]));
    expect(counts).toEqual({
      'choose.matrix': 60,
      'choose.bank': 60,
      'choose.noKey': 48,
      'order.label': 54,
      'order.pieces': 68,
      'short.blanks': 50,
      'short.sentence': 68,
      repeat: 77,
      'open.write': 84,
      'open.talk': 97,
      'open.form': 101,
      'open.para': 82,
      'open.dialog': 80,
      'open.ask': 84,
    });
  });
  it('không còn chữ trái Spec v2 (Show answer, Tap, điểm bài mở)', () => {
    const all = [...Object.values(FORM_TEXTS), ...Object.values(CHAT_TEXTS)].map(([t]) => t).join('\n');
    expect(all).not.toMatch(/show answer/i);
    expect(all).not.toMatch(/\bTap\b(?! (a|the|play|any|to))/);
    expect(FORM_TEXTS['tag.ready'][0]).toBe('Ready ✓');
  });
});

describe('varsOf, fillText, defaultText', () => {
  it('lấy biến không trùng, đã sắp xếp', () => {
    expect(varsOf('{b} {a} {b}')).toEqual(['a', 'b']);
    expect(varsOf('none')).toEqual([]);
  });
  it('điền biến, giữ biến thiếu', () => {
    expect(fillText('{n} of {total}', { n: 2 })).toBe('2 of {total}');
  });
  it('tra chữ mặc định ở cả hai lớp', () => {
    expect(defaultText('common.submit')).toBe('Submit');
    expect(defaultText('chat.enterCode')).toBe('Enter code');
    expect(defaultText('nope.nope')).toBeUndefined();
  });
});

describe('validateText', () => {
  it('khóa lạ', () => {
    expect(validateText('x.y', 'z')).toEqual([{ kind: 'unknownKey', key: 'x.y' }]);
  });
  it('trống, thiếu biến, biến lạ', () => {
    expect(validateText('common.items', ' ').map((p) => p.kind)).toEqual(['empty', 'missingVar']);
    expect(validateText('common.items', '{n} {m}')).toEqual([{ kind: 'unknownVar', key: 'common.items', name: 'm' }]);
  });
  it('chỉ cho thẻ <b> không thuộc tính', () => {
    expect(validateText('common.submit', '<b>Send</b>')).toEqual([]);
    expect(validateText('common.submit', '<i>x</i>').map((p) => p.kind)).toEqual(['badTag', 'badTag']);
    expect(validateText('common.submit', '<b onclick="x">y</b>').map((p) => p.kind)).toEqual(['badTag']);
    expect(validateText('common.submit', '<script>x</script>')).toHaveLength(2);
  });
});

describe('ghép 3 lớp', () => {
  const def = formDef('choose.matrix');
  it('mặc định → Task Form → bài', () => {
    const t = resolveFormTexts(
      def,
      { texts: { 'common.submit': 'Send', 'common.tryAgain': 'Again' } },
      { texts: { 'common.submit': 'Go' } },
    );
    expect(t['common.submit']).toBe('Go');
    expect(t['common.tryAgain']).toBe('Again');
    expect(t['common.correct']).toBe('✓ Correct');
  });
  it('bỏ khóa không thuộc nhóm của form', () => {
    const t = resolveFormTexts(def, { texts: { 'talk.good': 'x' } });
    expect(t).not.toHaveProperty('talk.good');
    expect(Object.keys(t)).toHaveLength(60);
  });
  it('tham số ghép theo lớp, chỉ tham số form có', () => {
    expect(resolveParams(def, { params: { nudgeMs: 3000 } }, { params: { stepMs: 500, minWords: 9 } })).toEqual({
      stepMs: 500,
      nudgeMs: 3000,
      viFromTry: 2,
      display: 'table',
    });
    expect(resolveParams(def)).toEqual(def.params);
  });
  it('câu Coach chung lấy từ Cấu hình', () => {
    const t = resolveChatTexts({ 'chat.enterCode': 'Type a code' });
    expect(t['chat.enterCode']).toBe('Type a code');
    expect(t['chat.keepGoing']).toBe('Keep going');
    expect(resolveChatTexts()['chat.enterCode']).toBe('Enter code');
  });
});

describe('tham số Task Form', () => {
  it('mặc định của mọi form qua lược đồ tham số của chính nó', () => {
    for (const d of FORM_DEFS) expect(paramsSchemaOf(d).safeParse(d.params).success).toBe(true);
  });
  it('lược đồ tham số từ chối tham số form không có', () => {
    expect(paramsSchemaOf(formDef('choose.noKey')).safeParse({ stepMs: 500 }).success).toBe(false);
  });
});
