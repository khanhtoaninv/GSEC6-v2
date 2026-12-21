import type { TaskDoc } from '@gsec/content/private';
import { describe, expect, it } from 'vitest';
import { fromStored, toStored } from './links';

const doc = (link?: TaskDoc['link']) =>
  ({ code: '60116', title: 't', form: 'open.talk', link, body: {} }) as unknown as TaskDoc;

describe('liên kết mã ↔ id (ADR 0005)', () => {
  const ids = new Map([['60115', 'id-115']]);

  it('bỏ mã 5 số khỏi nội dung lưu, đổi liên kết sang id', () => {
    const { content, unresolved } = toStored(doc({ from: '60115' }), ids);
    expect(content).not.toHaveProperty('code');
    expect(content.link).toEqual({ from: 'id-115' });
    expect(unresolved).toEqual([]);
  });
  it('liên kết tới mã chưa có thì bỏ và báo', () => {
    const { content, unresolved } = toStored(doc({ saveFor: '60199' }), ids);
    expect(content).not.toHaveProperty('link');
    expect(unresolved).toEqual(['60199']);
  });
  it('không có liên kết thì giữ nguyên', () => {
    expect(toStored(doc(), ids).content).not.toHaveProperty('link');
  });
  it('ghép lại theo mã hiện tại; id không còn thì giữ id để dễ thấy', () => {
    const { content } = toStored(doc({ from: '60115', saveFor: '60115' }), ids);
    expect(fromStored('60116', content, new Map([['id-115', '60117']])).link).toEqual({
      saveFor: '60117',
      from: '60117',
    });
    expect(fromStored('60116', content, new Map()).link).toEqual({ saveFor: 'id-115', from: 'id-115' });
    expect(fromStored('60116', toStored(doc(), ids).content, new Map()).code).toBe('60116');
  });
});
