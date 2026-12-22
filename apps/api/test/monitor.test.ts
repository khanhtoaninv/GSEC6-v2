// Giám sát (Spec 13.1 mục 7) và "Báo lỗi" (Q6 của GĐ4): giới hạn, phân trang, lọc, không lộ dữ liệu cá nhân.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { monitorSummary } from '../src/domain/monitor';
import { createHarness, type Harness } from './helpers/api';
import { finishDirect } from './helpers/work';

const DAY = 24 * 3_600_000;
let h: Harness;
let admin = '';
let teacher = '';
let an = '';
let anId = '';
beforeAll(async () => {
  h = await createHarness();
  await h.user('admin', 'quantri', 'quan-tri-vien-2026');
  await h.user('teacher', 'colan', 'giao-vien-2026-a');
  anId = await h.user('student', 'an', 'hocsinh-an-1', { fullName: 'Nguyễn An' });
  admin = (await h.login('quantri', 'quan-tri-vien-2026')).cookie;
  teacher = (await h.login('colan', 'giao-vien-2026-a')).cookie;
  an = (await h.login('an', 'hocsinh-an-1')).cookie;
});
afterAll(async () => h.dispose());
beforeEach(async () => {
  for (const t of [schema.problemReport, schema.notification, schema.aiLog, schema.recording, schema.attempt]) await h.db.delete(t);
  h.resetLimiter();
});

const get = async (path: string) => (await h.call('GET', `/api/admin/monitor/${path}`, { cookie: admin })).json;
const report = (text: string, code: string | null = '60113', cookie = an) => h.call('POST', '/api/problems', { cookie, body: { text, code, version: '0.5.3' } });

describe('quyền', () => {
  it('học sinh và giáo viên không vào được Giám sát; giáo viên không gửi báo lỗi', async () => {
    for (const cookie of [an, teacher]) {
      for (const p of ['summary', 'problems', 'zalo', 'ai', 'recordings', 'audit']) expect((await h.call('GET', `/api/admin/monitor/${p}`, { cookie })).status, p).toBe(403);
      expect((await h.call('POST', '/api/admin/monitor/problems/x', { cookie, body: { done: true } })).status).toBe(403);
    }
    expect((await report('x', null, teacher)).status).toBe(403);
  });
});

describe('báo lỗi', () => {
  it('lưu kèm mã và bản App; trống, quá 500 ký tự hoặc mã lạ thì 400 và không tốn lượt', async () => {
    for (const [text, code] of [['   ', null], ['x'.repeat(501), null], ['x', 'abc']] as const) expect((await report(text, code)).status).toBe(400);
    const r = await report('  Bấm Submit không được  ');
    expect(r.status).toBe(201);
    expect(r.json).toEqual({ left: 4 });
    expect((await get('problems')).rows).toMatchObject([{ username: 'an', text: 'Bấm Submit không được', code: '60113', version: '0.5.3', doneAt: null }]);
  });

  it('quá 5 lần một ngày thì 429 và không lưu', async () => {
    for (let i = 0; i < 5; i++) expect((await report(`lỗi ${i}`, null)).status).toBe(201);
    expect((await report('lần 6')).status).toBe(429);
    expect(await h.db.$count(schema.problemReport)).toBe(5);
  });

  it('đánh dấu xử lý: rời danh sách chưa xử lý, mở lại được; không có thì 404', async () => {
    await report('sai đáp án');
    const id = (await get('problems')).rows[0].id as string;
    const mark = (done: boolean, x = id) => h.call('POST', `/api/admin/monitor/problems/${x}`, { cookie: admin, body: { done } });
    expect((await mark(true)).status).toBe(200);
    expect((await get('problems')).rows).toEqual([]);
    expect((await get('problems?all=1')).rows).toHaveLength(1);
    expect((await get('summary')).problems).toBe(0);
    expect((await mark(false)).status).toBe(200);
    expect((await get('summary')).problems).toBe(1);
    expect((await mark(true, 'khong-co')).status).toBe(404);
  });

  it('phân trang 50 dòng, không sót dòng cùng thời điểm', async () => {
    for (let i = 0; i < 60; i++) await h.db.insert(schema.problemReport).values({ id: `p${String(i).padStart(2, '0')}`, userId: anId, text: `t${i}`, appVersion: '1', createdAt: 1000 + Math.floor(i / 20) });
    const first = await get('problems');
    expect(first.rows).toHaveLength(50);
    const second = await get(`problems?before=${encodeURIComponent(first.next)}`);
    expect(second.next).toBeNull();
    expect(new Set([...first.rows, ...second.rows].map((r: { id: string }) => r.id)).size).toBe(60);
    expect((await get('problems?before=linh-tinh')).rows).toHaveLength(50);
  });
});

describe('nhật ký', () => {
  it('Zalo: lọc trạng thái, mã Lesson, không có nội dung tin; đếm tin chờ quá giờ', async () => {
    const now = Date.now();
    const base = { studentId: anId, kind: 'lessonDone', payload: { grade: 6, unit: 1, lesson: 1, highlight: 'BÍ MẬT' }, createdAt: now };
    await h.db.insert(schema.notification).values({ ...base, id: 'n1', status: 'queued', nextAt: now - 3 * 3_600_000 });
    await h.db.insert(schema.notification).values({ ...base, id: 'n2', status: 'failed', attempts: 5, error: 'down', nextAt: now });
    const all = await h.call('GET', '/api/admin/monitor/zalo', { cookie: admin });
    expect(all.json.rows).toHaveLength(2);
    expect(all.text).not.toContain('BÍ MẬT');
    expect(all.text).not.toContain('Nguyễn An');
    expect((await get('zalo?status=failed')).rows).toMatchObject([{ id: 'n2', lesson: '60110', attempts: 5, error: 'down', username: 'an' }]);
    expect(await get('summary')).toMatchObject({ zalo: { queued: 1, sent: 0, failed: 1, cancelled: 0 }, zaloLate: 1, zaloSource: 'simulated' });
  });

  it('dịch vụ: mặc định chỉ hiện lỗi, không trả đầu ra thô; số liệu 24 giờ', async () => {
    const now = Date.now();
    const base = { role: 'ai', anonId: 'x', promptVersion: '1', output: { praise: 'BÀI LÀM' } };
    await h.db.insert(schema.aiLog).values({ ...base, id: 'a1', status: 'ok', createdAt: now });
    await h.db.insert(schema.aiLog).values({ ...base, id: 'a2', status: 'timeout', createdAt: now });
    await h.db.insert(schema.aiLog).values({ ...base, id: 'a3', status: 'down', createdAt: now - 2 * DAY });
    const r = await h.call('GET', '/api/admin/monitor/ai', { cookie: admin });
    expect(r.json.rows.map((x: { id: string }) => x.id)).toEqual(['a2', 'a3']);
    expect(r.text).not.toContain('BÀI LÀM');
    expect((await get('ai?all=1')).rows).toHaveLength(3);
    expect((await get('summary')).services).toEqual([{ service: 'ai', calls: 2, failed: 1 }]);
  });

  it('ghi âm: chỉ bản hết hạn trong 30 ngày, sớm nhất trước; bản quá hạn được đếm riêng', async () => {
    const now = Date.now();
    const attemptId = await finishDirect(h, anId, '60133');
    for (const [i, days] of [40, 20, 5, -1].entries()) {
      await h.db.insert(schema.recording).values({ id: `r${i}`, attemptId, unitIndex: i, r2Key: `rec/${i}`, durationMs: 1000, createdAt: now, expiresAt: now + days * DAY });
    }
    expect(await get('recordings')).toMatchObject({ total: 2, rows: [{ id: 'r2', code: '60133', item: 3, username: 'an' }, { id: 'r1' }] });
    expect((await monitorSummary(h.db)).recordings).toEqual({ total: 4, soon: 2, overdue: 1 });
  });

  it('nhật ký thao tác: tên người làm, tên tài khoản bị tác động, lọc theo nhóm', async () => {
    await h.call('POST', `/api/admin/accounts/${anId}/profile`, { cookie: admin, body: { fullName: 'Nguyễn An', zaloConsent: false, recordingConsent: false } });
    const { rows } = await get('audit?group=account');
    expect(rows[0]).toMatchObject({ action: 'account.profile', actor: 'quantri', target: 'an' });
    expect(rows.every((r: { action: string }) => r.action.startsWith('account.'))).toBe(true);
    expect((await get('audit?group=%25')).rows.length).toBeGreaterThan(0);
  });

  it('xóa tài khoản thì báo lỗi của em mất theo', async () => {
    const id = await h.user('student', 'tam', 'hocsinh-tam-1');
    await h.db.insert(schema.problemReport).values({ id: 'z', userId: id, text: 'x', appVersion: '1', createdAt: 1 });
    await h.db.delete(schema.user).where(eq(schema.user.id, id));
    expect(await h.db.query.problemReport.findFirst({ where: eq(schema.problemReport.id, 'z') })).toBeUndefined();
  });
});
