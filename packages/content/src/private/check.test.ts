import { describe, expect, it } from 'vitest';
import { FIXTURES, clone } from '../../test/fixtures';
import type { FormId } from '../public/formDef';
import { checkTask, type CheckContext } from './check';

type Doc = Record<string, unknown> & { body: Record<string, unknown> };

/** Sửa một bài mẫu rồi kiểm; trả về các thông báo theo mức. */
function run(form: FormId, edit: (d: Doc) => void, ctx?: CheckContext) {
  const doc = clone(FIXTURES[form]) as Doc;
  edit(doc);
  const r = checkTask(doc, ctx);
  return {
    r,
    errors: r.issues.filter((i) => i.level === 'error').map((i) => i.message),
    blocks: r.issues.filter((i) => i.level === 'block').map((i) => i.message),
  };
}

const items = (d: Doc) => d.body.items as Record<string, unknown>[];

describe('lỗi cấu trúc chung', () => {
  it('dữ liệu sai lược đồ thì không hợp lệ', () => {
    const r = checkTask({ code: '60113', form: 'choose.matrix' });
    expect(r.valid).toBe(false);
    expect(r.task).toBeUndefined();
  });
  it('form lạ thì không hợp lệ', () => {
    expect(checkTask({ ...FIXTURES.repeat, form: 'nope' }).valid).toBe(false);
  });
  it('trường lạ (gõ sai tên) là lỗi', () => {
    const { errors } = run('choose.matrix', (d) => (d.body.fulLines = []));
    expect(errors).toContain('Trường lạ, lược đồ không có.');
  });
  it('Task ID ngoài giới hạn là lỗi', () => {
    const { r } = run('choose.matrix', (d) => (d.code = '50113'));
    expect(r.valid).toBe(false);
  });
});

describe('việc chặn xuất bản chung (Spec 13.3)', () => {
  it('đếm số chỗ còn "…"', () => {
    const { r, blocks } = run('open.talk', (d) => {
      d.body.prompt = '…';
      d.body.followUp = '…';
    });
    expect(r.valid).toBe(true);
    expect(r.publishable).toBe(false);
    expect(blocks).toContain('Còn 2 chỗ chưa nhập.');
  });
  it('lời sửa AI nháp chặn xuất bản', () => {
    const { blocks } = run('open.write', (d) => {
      (d.body.frames as Record<string, unknown>[])[0]!.correction = { en: 'x', vi: 'y', status: 'ai_draft' };
    });
    expect(blocks).toContain('Lời sửa còn là AI nháp, cần duyệt.');
  });
  it('dev mở được bài còn lời sửa AI nháp (Q3 của GĐ3); staging vẫn chặn', () => {
    const edit = (d: Doc) => {
      (d.body.frames as Record<string, unknown>[])[0]!.correction = { en: 'x', vi: 'y', status: 'ai_draft' };
    };
    expect(run('open.write', edit, { target: 'dev' }).r.publishable).toBe(true);
    expect(run('open.write', edit, { target: 'staging' }).r.publishable).toBe(false);
  });
  it('nội dung giả định chỉ chặn khi xuất bản production', () => {
    const edit = (d: Doc) => (d.provisional = { flag: true, notes: [] });
    expect(run('choose.noKey', edit, { target: 'production' }).blocks).toHaveLength(1);
    expect(run('choose.noKey', edit, { target: 'staging' }).r.publishable).toBe(true);
  });
});

describe('liên kết', () => {
  it('mã liên kết sai định dạng hoặc trỏ chính nó là lỗi', () => {
    expect(run('open.write', (d) => (d.link = { saveFor: '123' })).errors).toHaveLength(1);
    expect(run('open.write', (d) => (d.link = { saveFor: '60115' })).errors).toEqual([
      'Task không liên kết với chính nó.',
    ]);
  });
  it('mã nhận chưa có trong Kho Task chặn xuất bản', () => {
    const { blocks } = run('open.write', () => undefined, { codes: new Set(['60115']) });
    expect(blocks).toEqual(['Mã liên kết 60116 chưa có trong Kho Task.']);
    expect(run('open.write', () => undefined, { codes: new Set(['60116']) }).r.publishable).toBe(true);
  });
  it('Nói với AI thiếu mã nguồn chặn xuất bản, không phải lỗi', () => {
    const { r, blocks } = run('open.talk', (d) => delete d.link);
    expect(r.valid).toBe(true);
    expect(blocks).toEqual(['Nói với AI chưa có mã nguồn.']);
  });
});

describe('ghi đè Task Form theo bài', () => {
  it('chữ và tham số hợp lệ thì qua', () => {
    const { r } = run('choose.matrix', (d) => {
      d.overrides = { texts: { 'choose.nudge': 'Answer all {n} first' }, params: { nudgeMs: 3000 } };
    });
    expect(r.publishable).toBe(true);
  });
  it('khóa chữ không thuộc form là lỗi', () => {
    const { errors } = run('choose.matrix', (d) => (d.overrides = { texts: { 'talk.good': 'x' } }));
    expect(errors).toEqual(['Khóa chữ "talk.good" không thuộc Task Form này.']);
  });
  it('chữ mất biến là lỗi', () => {
    const { errors } = run('choose.matrix', (d) => (d.overrides = { texts: { 'choose.nudge': 'Answer all' } }));
    expect(errors).toEqual(['Chữ ghi đè không hợp lệ (missingVar).']);
  });
  it('tham số ngoài giới hạn hoặc không có ở form là lỗi', () => {
    expect(run('choose.matrix', (d) => (d.overrides = { params: { nudgeMs: 1 } })).errors).toHaveLength(1);
    expect(run('choose.matrix', (d) => (d.overrides = { params: { minWords: 4 } })).errors).toHaveLength(1);
  });
});

describe('kiểm riêng theo form', () => {
  it('choose.matrix: đáp án ngoài nhãn, nhãn phụ lệch, câu đầy đủ lệch, thiếu gợi ý', () => {
    const { errors, blocks } = run('choose.matrix', (d) => {
      items(d)[0]!.key = 'X';
      items(d)[1]!.key = '…';
      delete items(d)[1]!.h;
      d.body.labelSub = ['a'];
      d.body.fullLines = ['one'];
    });
    expect(errors).toEqual([
      'Đáp án câu 1 "X" không có trong nhãn cột.',
      'Số nhãn phụ phải bằng số nhãn cột.',
      'Câu đầy đủ: có 1 dòng, bài có 2 câu.',
    ]);
    expect(blocks).toEqual(['Câu 2 chưa có đáp án.', 'Câu 2 chưa có gợi ý đủ 3 bậc.', 'Còn 1 chỗ chưa nhập.']);
  });
  it('choose.bank: đáp án ngoài ngân hàng, dùng quá số lần, thiếu đáp án', () => {
    const { errors, blocks } = run('choose.bank', (d) => {
      d.body.items = [{ key: 'art' }, { key: 'art' }, { key: 'pe' }, { key: '…' }];
      d.body.fullLines = ['1', '2', '3', '4'];
    });
    expect(errors).toEqual(['Đáp án câu 3 "pe" không có trong ngân hàng.', '"art" là đáp án của 2 câu, vượt số lần dùng 1.']);
    expect(blocks).toContain('Câu 4 chưa có đáp án.');
  });
  it('choose.noKey: lựa chọn trùng', () => {
    expect(run('choose.noKey', (d) => (d.body.options = ['a', 'a'])).errors).toEqual(['Có lựa chọn trùng nhau.']);
  });
  it('order.label: thứ tự không đủ nhãn, thiếu câu, thiếu gợi ý', () => {
    const { errors, blocks } = run('order.label', (d) => {
      const g = (d.body.groups as Record<string, unknown>[])[0]!;
      g.key = ['1', '1', '2'];
      g.sentences = { '1': 'a', '2': 'b' };
      delete g.h;
    });
    expect(errors).toEqual([
      'Dãy 1: thứ tự đúng phải dùng đủ mỗi nhãn một lần.',
      'Dãy 1: thiếu câu của nhãn "3".',
    ]);
    expect(blocks).toEqual(['Dãy 1 chưa có gợi ý đủ 3 bậc (chung hoặc theo từng vị trí).']);
  });
  it('order.label: gợi ý theo vị trí thay cho gợi ý chung, bỏ qua vị trí cố định', () => {
    const ok = run('order.label', (d) => {
      const g = (d.body.groups as Record<string, unknown>[])[0]!;
      delete g.h;
      g.placeHints = [[], ['a', 'b', 'c'], ['a', 'b', 'c']];
    });
    expect(ok.r.publishable).toBe(true);
    const bad = run('order.label', (d) => {
      const g = (d.body.groups as Record<string, unknown>[])[0]!;
      g.placeHints = [['a', 'b', 'c']];
    });
    expect(bad.errors).toEqual(['Dãy 1: gợi ý theo vị trí phải có 3 phần tử.']);
  });
  it('order.pieces: thiếu câu đúng', () => {
    expect(run('order.pieces', (d) => (items(d)[0]!.key = '')).blocks).toEqual(['Câu 1 chưa có câu đúng.']);
  });
  it('short.blanks: số nhóm đáp án lệch số chỗ trống, nhóm rỗng', () => {
    const { errors, blocks } = run('short.blanks', (d) => (items(d)[0]!.accept = [[]]));
    expect(errors).toEqual(['Câu 1: có 2 chỗ trống nhưng 1 nhóm đáp án.']);
    expect(blocks).toEqual(['Câu 1, chỗ 1 chưa có đáp án.']);
  });
  it('short.sentence: chưa có đáp án chấp nhận', () => {
    expect(run('short.sentence', (d) => (items(d)[0]!.accept = [])).blocks).toEqual([
      'Câu 1 chưa có đáp án chấp nhận.',
    ]);
  });
  it('repeat: chữ trống, số đoạn audio lệch', () => {
    const { errors, blocks } = run('repeat', (d) => {
      (d.body.units as Record<string, unknown>[])[0]!.text = '';
      d.body.audio = { segments: [{ label: '1', start: 0, end: 1 }, { label: '2', start: 1, end: 2 }] };
    });
    expect(errors).toEqual([]);
    expect(blocks).toEqual(['Đơn vị 1 chưa có chữ để đọc.', 'Audio mẫu có 2 đoạn, bài có 1 đơn vị.']);
  });
  it('open.write: khung chưa có quy tắc', () => {
    const { blocks } = run('open.write', (d) => {
      (d.body.frames as Record<string, unknown>[])[0]!.rules = [];
    });
    expect(blocks).toEqual(['Khung 1 chưa có quy tắc kiểm tra.']);
  });
  it('open.talk: chưa có tiêu chí', () => {
    expect(run('open.talk', (d) => (d.body.rubric = [])).blocks).toEqual(['Chưa có tiêu chí nào cho AI.']);
  });
  it('open.form: dòng lựa chọn thiếu lựa chọn, thiếu dòng chọn trường, trường lạ, thiếu kho', () => {
    const a = run('open.form', (d) => {
      const f = d.body.fields as Record<string, unknown>[];
      f[0]!.choices = ['A'];
      f[0]!.role = 'fact';
      d.body.schools = [{ name: 'Z', facts: [], activities: [] }];
    });
    expect(a.errors).toEqual([
      'Dòng 1 là dòng lựa chọn nhưng có ít hơn 2 lựa chọn.',
      'Có dòng kiểm theo trường nhưng thiếu dòng chọn trường.',
      'Trường "Z" không có trong dòng chọn trường.',
    ]);
    expect(run('open.form', (d) => delete d.body.schools).blocks).toEqual(['Chưa có kho chi tiết theo trường.']);
  });
  it('open.form: không có dòng kiểm theo trường thì không cần kho', () => {
    const { r } = run('open.form', (d) => {
      d.body.fields = [{ label: 'Name', kind: 'text' }];
      delete d.body.schools;
    });
    expect(r.publishable).toBe(true);
  });
  it('open.para: số từ ngược, tiêu chí thiếu từ khóa', () => {
    const { errors, blocks } = run('open.para', (d) => {
      d.body.words = { min: 60, max: 50 };
      (d.body.criteria as Record<string, unknown>[])[0]!.keywords = [];
    });
    expect(errors).toEqual(['Số từ tối thiểu lớn hơn số từ tối đa.']);
    expect(blocks).toEqual(['Tiêu chí 1 chưa có từ khóa.']);
  });
  it('open.dialog: thiếu câu mẫu và gợi ý', () => {
    const { blocks } = run('open.dialog', (d) => {
      const q = (d.body.questions as Record<string, unknown>[])[0]!;
      q.model = '';
      delete q.h;
    });
    expect(blocks).toEqual(['Câu hỏi 1 chưa có câu mẫu.', 'Câu 1 chưa có gợi ý đủ 3 bậc.']);
  });
  it('open.ask: thiếu câu hỏi mẫu và câu trả lời', () => {
    const { blocks } = run('open.ask', (d) => {
      const f = (d.body.fields as Record<string, unknown>[])[0]!;
      f.model = '…';
      f.answer = '';
    });
    expect(blocks).toEqual([
      'Trường 1 chưa có câu hỏi mẫu.',
      'Trường 1 chưa có câu trả lời của AI.',
      'Còn 1 chỗ chưa nhập.',
    ]);
  });
  it('gợi ý chung đủ 3 bậc thay cho gợi ý từng câu', () => {
    const { r } = run('choose.matrix', (d) => {
      for (const it of items(d)) delete it.h;
      d.body.h = ['a', 'b', 'c'];
    });
    expect(r.publishable).toBe(true);
  });
});
