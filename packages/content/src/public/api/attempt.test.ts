import { describe, expect, it } from 'vitest';
import { Finish } from './attempt';

const base = { items: [], firstCount: 0, total: 1, next: null, unitDone: true };
const item = { n: 1, answer: 'x', tries: 1 };

describe('card kết thúc', () => {
  it('bài mở chỉ có nhãn: có điểm ở câu hay điểm trung bình đều bị từ chối (B7)', () => {
    const open = { ...base, kind: 'open', items: [{ ...item, label: 'improved' }], criteria: [{ text: 'Language', label: 'ready' }], saved: { count: 4, code: '60116' } };
    expect(Finish.safeParse(open).success).toBe(true);
    expect(Finish.safeParse({ ...open, average: 80 }).success).toBe(false);
    expect(Finish.safeParse({ ...open, items: [{ ...item, label: 'ready', score: 80 }] }).success).toBe(false);
    expect(Finish.safeParse({ ...open, criteria: [{ text: 'Language', label: 'first' }] }).success).toBe(false);
  });
  it('bài thang điểm có điểm từng đơn vị và điểm trung bình', () => {
    expect(Finish.safeParse({ ...base, kind: 'scale', average: 83, simulated: true, items: [{ ...item, label: 'practise', score: 64 }] }).success).toBe(true);
    expect(Finish.safeParse({ ...base, kind: 'scale', average: 101 }).success).toBe(false);
  });
});
