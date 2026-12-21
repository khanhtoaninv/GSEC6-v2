import { describe, expect, it } from 'vitest';
import { FIXTURES, PRIVATE_FIELD_NAMES, clone } from '../../test/fixtures';
import { FORM_IDS } from '../public/formDef';
import { PUBLIC_FORMS } from '../public/forms';
import { PublicTask } from '../public/task';
import { checkTask } from './check';
import type { TaskDoc } from './task';
import { toPublic } from './toPublic';
import { walk } from './walk';

function publicKeys(value: unknown): string[] {
  const keys: string[] = [];
  walk(value, (v) => {
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) keys.push(...Object.keys(v));
  });
  return keys;
}

describe.each(FORM_IDS)('%s', (form) => {
  const result = checkTask(FIXTURES[form]);

  it('bài mẫu hợp lệ và xuất bản được', () => {
    expect(result.issues).toEqual([]);
    expect(result.publishable).toBe(true);
  });

  it('bản công khai không chứa giá trị nào của phần riêng', () => {
    const pub = toPublic(result.task as TaskDoc);
    expect(JSON.stringify(pub)).not.toContain('SECRET');
  });

  it('bản công khai không có tên trường của phần riêng', () => {
    const keys = publicKeys(toPublic(result.task as TaskDoc));
    for (const name of PRIVATE_FIELD_NAMES) expect(keys).not.toContain(name);
  });

  it('bản công khai qua đúng lược đồ công khai của form', () => {
    const pub = toPublic(result.task as TaskDoc);
    expect(PublicTask.safeParse(pub).success).toBe(true);
    expect(PUBLIC_FORMS[form].publicBody.safeParse(pub.body).success).toBe(true);
  });

  it('trường lạ thêm vào phần riêng vẫn bị lọc (danh sách cho phép)', () => {
    const task = clone(result.task as TaskDoc);
    const injected = { ...task, extra: 'SECRET', body: { ...task.body, extraSecret: 'SECRET' } };
    expect(JSON.stringify(toPublic(injected as TaskDoc))).not.toContain('SECRET');
  });
});

describe('order.label', () => {
  it('tự điền nhãn câu đầu cố định khi gửi App', () => {
    const pub = toPublic(checkTask(FIXTURES['order.label']).task as TaskDoc);
    expect(pub.body).toEqual({ groups: [{ labels: ['1', '2', '3'], fixedFirst: true, fixedLabel: '3' }] });
  });

  it('không điền nhãn khi không có câu cố định', () => {
    const doc = clone(FIXTURES['order.label']) as { body: { groups: { fixedFirst?: boolean }[] } };
    (doc.body.groups[0] as { fixedFirst?: boolean }).fixedFirst = false;
    const pub = toPublic(checkTask(doc).task as TaskDoc);
    expect(JSON.stringify(pub)).not.toContain('fixedLabel');
  });
});

describe('bản công khai chung', () => {
  it('giữ liên kết và lời dẫn, bỏ nhãn kỹ năng và cờ giả định', () => {
    const pub = toPublic(checkTask(FIXTURES['open.talk']).task as TaskDoc);
    expect(pub.link).toEqual({ from: '60115' });
    expect(pub.intro.heading).toBe('Heading');
    expect(Object.keys(pub).sort()).toEqual(['body', 'code', 'form', 'intro', 'introVi', 'link', 'title']);
  });
});
