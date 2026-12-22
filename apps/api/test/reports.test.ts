// Báo cáo Lesson và Unit, hoàn thành Lesson, khen thưởng (Spec 10.2, 10.3, 12; B7).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { countedTasks } from '../src/domain/lessons';
import { dayOf, milestonesOf, streakOf } from '../src/domain/rewards';
import { createHarness, type Harness } from './helpers/api';
import { LESSON_1, do60113, finishDirect } from './helpers/work';

let h: Harness;
const jar: Record<string, string> = {};
const ids: Record<string, string> = {};
beforeAll(async () => {
  h = await createHarness();
  for (const [name, role, pw] of [
    ['co-lan', 'teacher', 'giao-vien-lan-1'],
    ['thay-huy', 'teacher', 'giao-vien-huy-1'],
    ['anh', 'student', 'hocsinh-anh-1'],
    ['binh', 'student', 'hocsinh-binh-1'],
    ['chi', 'student', 'hocsinh-chi-1'],
  ] as const) {
    ids[name] = await h.user(role, name, pw, { fullName: `Tên ${name}` });
    jar[name] = (await h.login(name, pw)).cookie;
  }
});
afterAll(async () => h.dispose());
const get = (who: string, path: string) => h.call('GET', path, { cookie: jar[who] as string });
const DAY = 24 * 3_600_000;

describe('khen thưởng', () => {
  it('chuỗi ngày: tính tới hôm nay hoặc hôm qua, đứt thì về 0; đổi ngày lúc 0 giờ Việt Nam', () => {
    expect(streakOf([], 10)).toBe(0);
    expect(streakOf([10, 9, 8, 6], 10)).toBe(3);
    expect(streakOf([9, 8], 10)).toBe(2);
    expect(streakOf([8, 7], 10)).toBe(0);
    const midnight = Date.UTC(2026, 11, 22, 17);
    expect(dayOf(midnight) - dayOf(midnight - 1)).toBe(1);
  });
  it('mốc 1, 5, 10 mã', () => {
    expect([0, 1, 4, 5, 12].map(milestonesOf)).toEqual([[], [1], [1], [1, 5], [1, 5, 10]]);
  });
});

describe('hoàn thành Lesson', () => {
  it('mã optional không tính, trừ khi cả Lesson là optional', () => {
    const a = { optional: false };
    const b = { optional: true };
    expect(countedTasks([a, b])).toEqual([a]);
    expect(countedTasks([b, b])).toHaveLength(2);
  });

  it('chỉ báo ở mã cuối cùng còn thiếu, và chỉ lần đầu; lượt bỏ dở không tính', async () => {
    expect(await do60113(h, jar.anh as string)).not.toHaveProperty('lessonDone');
    const [last, ...rest] = LESSON_1;
    for (const code of rest) await finishDirect(h, ids.binh as string, code);
    await finishDirect(h, ids.binh as string, last as string, { status: 'abandoned' });
    expect(await do60113(h, jar.binh as string)).not.toHaveProperty('lessonDone');
    await h.d1.prepare('DELETE FROM attempt WHERE student_id = ?').bind(ids.binh).run();
    for (const code of LESSON_1) await finishDirect(h, ids.binh as string, code);
    expect(await do60113(h, jar.binh as string)).toMatchObject({ lessonDone: { lesson: 1, report: '60110' } });
    expect(await do60113(h, jar.binh as string)).not.toHaveProperty('lessonDone');
  });
});

describe('GET /api/reports/:code', () => {
  it('Lesson: tiến độ, kết quả, điểm mạnh, mã cần ôn, huy hiệu, chuỗi ngày', async () => {
    const chi = ids.chi as string;
    const now = Date.now();
    await finishDirect(h, chi, '60111', { at: now - 2 * DAY, labels: ['kept', 'kept'] });
    await finishDirect(h, chi, '60111', { at: now - DAY, labels: ['first', 'first', 'fourthPlus'] });
    await finishDirect(h, chi, '60112', { at: now });
    await finishDirect(h, chi, '60115', { at: now, labels: ['ready', 'improved', 'practise', 'kept'], result: { kind: 'open', firstCount: 1, total: 4 } });
    await h.db.insert(schema.lessonTitle).values({ grade: 6, unitNo: 1, lesson: 1, title: 'Getting started' });
    const r = await get('chi', '/api/reports/60110');
    expect(r.json).toMatchObject({
      kind: 'lesson', code: '60110', unitName: 'My New School', lesson: 1, lessonTitle: 'Getting started',
      done: 3, total: 6, complete: false, milestones: [1], streak: 3,
    });
    expect(r.json.lessons).toHaveLength(8);
    const at = (code: string) => r.json.tasks.find((t: { code: string }) => t.code === code);
    expect(at('60111')).toMatchObject({ runs: 2, result: { kind: 'scored', first: 2, total: 3 } });
    // Bài mở: chỉ nhãn, không có con số nào (B7).
    expect(at('60115').result).toEqual({ kind: 'open', label: 'practise' });
    expect(at('60116')).toMatchObject({ runs: 0, result: null });
    expect(r.json.review.map((x: { code: string }) => x.code)).toEqual(['60115', '60111']);
    expect(r.json.strengths).not.toContain('open');
  });

  it('Unit: có dòng từng Lesson, không kèm danh sách mã; Lesson xong hết thì complete', async () => {
    const r = await get('binh', '/api/reports/60100');
    expect(r.json).toMatchObject({ kind: 'unit', code: '60100', lesson: null, done: 6, total: 47, complete: false, tasks: [], milestones: [1, 5] });
    expect(r.json.lessons[0]).toMatchObject({ lesson: 1, code: '60110', done: 6, total: 6, complete: true });
    expect((await get('binh', '/api/reports/60110')).json).toMatchObject({ complete: true, done: 6 });
  });

  it('mã sai 400, Unit không có bài 404, chưa đăng nhập 401, giáo viên 403', async () => {
    expect((await get('chi', '/api/reports/60113')).status).toBe(400);
    expect((await get('chi', '/api/reports/60190')).status).toBe(404);
    expect((await get('chi', '/api/reports/70100')).status).toBe(404);
    expect((await h.call('GET', '/api/reports/60110')).status).toBe(401);
    expect((await get('co-lan', '/api/reports/60110')).status).toBe(403);
  });
});

describe('báo cáo ở trang Giáo viên', () => {
  it('bản đầy đủ cho lớp mình; ngoài lớp, ngoài khối, lớp người khác đều 404', async () => {
    const id = (await h.call('POST', '/api/classes', { cookie: jar['co-lan'] as string, body: { name: '6A', grade: 6 } })).json.id as string;
    const code = (await get('co-lan', `/api/classes/${id}`)).json.joinCode;
    await h.call('POST', '/api/my/classes/join', { cookie: jar.chi as string, body: { code } });
    const path = (who: string, report = '60100') => `/api/classes/${id}/students/${ids[who]}/reports/${report}`;
    const r = await get('co-lan', path('chi'));
    expect(r.json.tasks).toHaveLength(47);
    expect(r.json.review.length).toBeGreaterThan(0);
    expect((await get('co-lan', path('binh'))).status).toBe(404);
    expect((await get('co-lan', path('chi', '70100'))).status).toBe(404);
    expect((await get('co-lan', path('chi', '60111'))).status).toBe(400);
    expect((await get('thay-huy', path('chi'))).status).toBe(404);
    expect((await get('chi', path('chi'))).status).toBe(403);
  });
});
