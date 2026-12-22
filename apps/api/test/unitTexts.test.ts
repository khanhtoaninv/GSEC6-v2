import { formModule, type TaskDoc } from '@gsec/content/private';
import { describe, expect, it } from 'vitest';
import { docs } from './helpers/api';

const texts = (code: string) => {
  const d = docs.find((x) => x.code === code) as TaskDoc;
  return formModule(d.form).unitTexts(d.body);
};

describe('chữ nhận ra từng câu ở trang Giáo viên', () => {
  it('cả 47 mã: bài có chấm thì câu nào cũng có chữ', () => {
    for (const d of docs) {
      const list = formModule(d.form).unitTexts(d.body);
      if (d.form === 'choose.noKey') expect(list).toEqual([]);
      else expect(list.length, d.code).toBeGreaterThan(0);
      for (const s of list) expect(s.trim(), d.code).not.toBe('');
    }
  });

  it('bài sắp xếp theo nhãn đếm theo vị trí, không tính câu cố định', () => {
    const d = docs.find((x) => x.code === '60164') as Extract<TaskDoc, { form: 'order.label' }>;
    expect(texts('60164')).toHaveLength(d.body.groups.reduce((n, g) => n + g.labels.length - (g.fixedFirst ? 1 : 0), 0));
    expect(texts('60164')[0]).toMatch(/2\. /);
  });
});
