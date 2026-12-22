import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { createHarness, docOf, type Harness } from './helpers/api';

let h: Harness;
let an = '';
let binh = '';

type Item = { key: string; h: string[] };
const matrix = docOf('60113').body as { labels: string[]; items: Item[] };
const keys = matrix.items.map((i) => i.key);
const wrongOf = (k: string) => matrix.labels.find((l) => l !== k) as string;

beforeAll(async () => {
  h = await createHarness();
  await h.user('student', 'an', 'hocsinh-an-1', { fullName: 'Nguyễn An' });
  await h.user('student', 'binh', 'hocsinh-binh-1');
  await h.user('teacher', 'giaovien', 'giao-vien-2026-x');
  an = (await h.login('an', 'hocsinh-an-1')).cookie;
  binh = (await h.login('binh', 'hocsinh-binh-1')).cookie;
});
afterAll(async () => h.dispose());

const start = async (code: string, cookie = an) =>
  (await h.call('POST', '/api/attempts', { cookie, body: { code } })).json.attemptId as string;

describe('danh sách và mở mã', () => {
  it('liệt kê mã đã xuất bản của khối 6, Unit 1', async () => {
    const r = await h.call('GET', '/api/tasks', { cookie: an });
    expect(r.json).toMatchObject({ grade: 6, unit: 1, unitName: 'My New School' });
    const codes = r.json.tasks.map((t: { code: string }) => t.code);
    expect(codes).toContain('60113');
    expect(codes).toEqual([...codes].sort());
  });

  it('mở bài Chọn: không có đáp án, gợi ý hay script trong phản hồi', async () => {
    const r = await h.call('GET', '/api/tasks/60113', { cookie: an });
    expect(r.json.status).toBe('ready');
    expect(r.json.task.code).toBe('60113');
    expect(r.text).not.toMatch(/"key"|"h"|"fullLines"/);
    for (const it of matrix.items) expect(r.text).not.toContain(it.h[0]);
  });

  it('mã của dạng chưa có ở bản này trả later; mã không có 404; mã sai dạng 400', async () => {
    // Kho Task có thể có dạng mới hơn bản máy chủ này.
    await h.d1.prepare("UPDATE task SET form_id = 'open.future' WHERE code = '60116'").run();
    const r = await h.call('GET', '/api/tasks/60116', { cookie: an });
    expect(r.json.status).toBe('later');
    expect((await h.call('GET', '/api/tasks/69999', { cookie: an })).status).toBe(404);
    expect((await h.call('GET', '/api/tasks/abc', { cookie: an })).status).toBe(400);
    expect((await h.call('POST', '/api/attempts', { cookie: an, body: { code: '60116' } })).status).toBe(404);
    await h.d1.prepare("UPDATE task SET form_id = 'open.talk' WHERE code = '60116'").run();
  });

  it('giáo viên không làm bài (403); chưa đăng nhập 401', async () => {
    const gv = (await h.login('giaovien', 'giao-vien-2026-x')).cookie;
    expect((await h.call('GET', '/api/tasks', { cookie: gv })).status).toBe(403);
    expect((await h.call('GET', '/api/tasks')).status).toBe(401);
  });
});

describe('lượt làm bài Chọn (Cả bài + bậc thang sửa)', () => {
  it('đúng hết ở lần 1: card kết thúc ngay, có đáp án và mã kế tiếp', async () => {
    const id = await start('60113');
    const r = await h.call('POST', `/api/attempts/${id}/first`, { cookie: an, body: { answers: keys } });
    expect(r.json.step).toBeNull();
    expect(r.json.finish).toMatchObject({ kind: 'scored', firstCount: keys.length, total: keys.length, unitDone: false });
    expect(r.json.finish.items.map((i: { key: string }) => i.key)).toEqual(keys);
    expect(r.json.finish.next.code > '60113').toBe(true);
    const list = (await h.call('GET', '/api/tasks', { cookie: an })).json.tasks as { code: string; done: boolean }[];
    expect(list.find((t) => t.code === '60113')?.done).toBe(true);
  });

  it('sai hết: từng bước sửa có gợi ý của máy chủ, không lộ đáp án tới khi xong', async () => {
    const id = await start('60113');
    const first = await h.call('POST', `/api/attempts/${id}/first`, { cookie: an, body: { answers: keys.map(wrongOf) } });
    expect(first.json.results.every((x: { ok: boolean }) => !x.ok)).toBe(true);
    expect(first.json.finish).toBeNull();
    let step = first.json.step;
    expect(step).toMatchObject({ item: 0, tryNo: 2, order: 1, count: keys.length, hint: matrix.items[0]?.h[0] });
    expect(step.locked).toContain(wrongOf(keys[0] as string));
    expect(first.text).not.toMatch(/"key"/);
    let finish = null;
    for (let guard = 0; step && guard < 50; guard++) {
      const r = await h.call('POST', `/api/attempts/${id}/repair`, { cookie: an, body: { item: step.item, answer: keys[step.item] } });
      expect(r.json.ok).toBe(true);
      step = r.json.step;
      finish = r.json.finish;
    }
    expect(finish).toMatchObject({ firstCount: 0, total: keys.length });
    expect(finish.items.every((i: { label: string }) => i.label === 'second')).toBe(true);
    const units = await h.d1.prepare('SELECT count(*) AS n FROM attempt_unit WHERE attempt_id = ?').bind(id).first<{ n: number }>();
    expect(units?.n).toBe(keys.length);
    const row = await h.d1.prepare('SELECT status, state FROM attempt WHERE id = ?').bind(id).first<{ status: string; state: string | null }>();
    expect(row).toEqual({ status: 'finished', state: null });
    expect((await h.call('POST', `/api/attempts/${id}/repair`, { cookie: an, body: { item: 0, answer: keys[0] } })).status).toBe(404);
  });

  it('sửa sai câu không phải câu đang sửa hoặc gửi lần 1 hai lần: 400', async () => {
    const id = await start('60113');
    await h.call('POST', `/api/attempts/${id}/first`, { cookie: an, body: { answers: keys.map(wrongOf) } });
    expect((await h.call('POST', `/api/attempts/${id}/repair`, { cookie: an, body: { item: 3, answer: keys[3] } })).status).toBe(400);
    expect((await h.call('POST', `/api/attempts/${id}/first`, { cookie: an, body: { answers: keys } })).status).toBe(400);
  });

  it('lượt của học sinh khác không xem, không gửi được (404); bỏ dở thì lượt đóng', async () => {
    const id = await start('60113');
    expect((await h.call('POST', `/api/attempts/${id}/first`, { cookie: binh, body: { answers: keys } })).status).toBe(404);
    await h.call('POST', `/api/attempts/${id}/abandon`, { cookie: an });
    expect((await h.call('POST', `/api/attempts/${id}/first`, { cookie: an, body: { answers: keys } })).status).toBe(404);
  });

  it('mở lượt mới thì lượt đang dở bị bỏ (B2) và lượt ghim phiên bản bài', async () => {
    const a = await start('60121', binh);
    const b = await start('60113', binh);
    const rows = await h.d1.prepare('SELECT id, status, task_version_id AS v, form_version_id AS f FROM attempt WHERE id IN (?, ?)').bind(a, b).all<{ id: string; status: string; v: string; f: string }>();
    const byId = new Map(rows.results.map((r) => [r.id, r]));
    expect(byId.get(a)?.status).toBe('abandoned');
    expect(byId.get(b)?.status).toBe('open');
    expect(byId.get(b)?.v).toBeTruthy();
    expect(byId.get(b)?.f).toBeTruthy();
  });
});

describe('bài không chấm (choose.noKey)', () => {
  const opts = (docOf('60186').body as { options: string[] }).options;

  it('lưu lựa chọn, card kết thúc kiểu saved; lựa chọn lạ thì 400', async () => {
    const id = await start('60186');
    expect((await h.call('POST', `/api/attempts/${id}/save`, { cookie: an, body: { choice: 'không có' } })).status).toBe(400);
    const r = await h.call('POST', `/api/attempts/${id}/save`, { cookie: an, body: { choice: opts[1] } });
    expect(r.json).toMatchObject({ kind: 'saved', choice: opts[1] });
    expect((await h.call('POST', `/api/attempts/${id}/save`, { cookie: an, body: { choice: opts[1] } })).status).toBe(404);
  });

  it('gửi lần 1 kiểu Chọn vào bài không chấm thì 404', async () => {
    const id = await start('60186');
    expect((await h.call('POST', `/api/attempts/${id}/first`, { cookie: an, body: { answers: ['a'] } })).status).toBe(404);
  });
});

describe('ghim phiên bản (Spec 14.3)', () => {
  it('xuất bản bản mới giữa chừng không đổi lượt đang làm; lượt sau dùng bản mới', async () => {
    const id = await start('60113', binh);
    const t = await h.db.query.task.findFirst({ where: eq(schema.task.code, '60113') });
    const v1 = await h.db.query.taskVersion.findFirst({ where: eq(schema.taskVersion.taskId, t?.id as string) });
    const content = structuredClone(v1?.content) as { body: { items: { key: string }[] } };
    const changed = keys.map((k) => (k === 'a' ? 'b' : 'a'));
    content.body.items.forEach((it, i) => (it.key = changed[i] as string));
    await h.db.insert(schema.taskVersion).values({ id: crypto.randomUUID(), taskId: t?.id as string, version: 2, content, provisional: true, publishedAt: Date.now(), createdAt: Date.now() });
    const old = await h.call('POST', `/api/attempts/${id}/first`, { cookie: binh, body: { answers: keys } });
    expect(old.json.finish).toMatchObject({ firstCount: keys.length });
    const id2 = await start('60113', binh);
    const now = await h.call('POST', `/api/attempts/${id2}/first`, { cookie: binh, body: { answers: changed } });
    expect(now.json.finish).toMatchObject({ firstCount: keys.length });
  });
});
