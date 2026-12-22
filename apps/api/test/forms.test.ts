// Lượt làm của Sắp xếp và Trả lời ngắn qua API (Kế hoạch v2 12.2 bước 2.4).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHarness, docOf, type Harness } from './helpers/api';

let h: Harness;
let an = '';
let binh = '';
beforeAll(async () => {
  h = await createHarness();
  await h.user('student', 'an', 'hocsinh-an-1');
  await h.user('student', 'binh', 'hocsinh-binh-1');
  await h.user('teacher', 'giaovien', 'giao-vien-2026-x');
  an = (await h.login('an', 'hocsinh-an-1')).cookie;
  binh = (await h.login('binh', 'hocsinh-binh-1')).cookie;
});
afterAll(async () => h.dispose());

const PRIVATE = /"(key|accept|sentences|fullLines|fullLine|placeHints|why|h)":/;
const start = async (code: string) => (await h.call('POST', '/api/attempts', { cookie: an, body: { code } })).json.attemptId as string;
const post = (id: string, what: string, body: unknown, cookie = an) => h.call('POST', `/api/attempts/${id}/${what}`, { cookie, body });
const units = async (id: string) =>
  (await h.d1.prepare('SELECT unit_index AS i, tries, label, input_mode AS mode FROM attempt_unit WHERE attempt_id = ? ORDER BY unit_index').bind(id).all()).results;

describe('mở mã', () => {
  it.each(['60131', '60133', '60134', '60144', '60163', '60164', '60174'])('%s mở được, không kèm đáp án', async (code) => {
    const r = await h.call('GET', `/api/tasks/${code}`, { cookie: an });
    expect(r.json.status).toBe('ready');
    expect(r.text).not.toMatch(PRIVATE);
  });
});

describe('order.label', () => {
  it('60144: hai dãy, một lần nộp; sửa theo vị trí; đáp án chỉ ở card kết thúc', async () => {
    const id = await start('60144');
    // Dãy A đổi chỗ hai vị trí đầu, dãy B đúng.
    const first = await post(id, 'first', { answers: ['c', 'b', 'd', 'a', 'b', 'c', 'd', 'a', 'e'] });
    expect(first.json.results.filter((x: { ok: boolean }) => !x.ok)).toHaveLength(2);
    expect(first.json.step).toMatchObject({ item: 0, n: 1, count: 2 });
    expect(first.text).not.toMatch(PRIVATE);
    expect(first.json.finish).toBeNull();
    const r1 = await post(id, 'repair', { item: 0, answer: 'b' });
    expect(r1.json).toMatchObject({ ok: true, step: { item: 1, n: 2 } });
    const r2 = await post(id, 'repair', { item: 1, answer: 'c' });
    expect(r2.json.finish).toMatchObject({ firstCount: 7, total: 9, groups: [{ name: 'Conversation A', order: ['b', 'c', 'd', 'a'], label: 'third' }, { name: 'Conversation B', label: 'first' }] });
    expect(await units(id)).toHaveLength(9);
  });
  it('60164: câu 4 cố định, chỉ nhận 4 vị trí', async () => {
    const id = await start('60164');
    expect((await post(id, 'first', { answers: ['4', '2', '5', '1', '3'] })).status).toBe(400);
    const r = await post(id, 'first', { answers: ['2', '5', '1', '3'] });
    expect(r.json.finish).toMatchObject({ firstCount: 4, total: 4 });
  });
});

describe('short.blanks', () => {
  const accept = (docOf('60131').body as { items: { accept: string[][] }[] }).items.map((i) => i.accept.map((a) => a[0] as string));
  it('60131: nhận mảng chữ cho mỗi câu; ghi cách nhập type', async () => {
    const id = await start('60131');
    const wrong = accept.map((a, i) => (i === 6 ? ['Does', 'wear'] : a));
    const first = await post(id, 'first', { answers: wrong });
    expect(first.json.step).toMatchObject({ item: 6, tryNo: 2, locked: [] });
    expect(first.text).not.toMatch(PRIVATE);
    expect((await post(id, 'repair', { item: 6, answer: 'Do' })).status).toBe(400);
    const r = await post(id, 'repair', { item: 6, answer: ['do', 'wear'] });
    expect(r.json.finish).toMatchObject({ firstCount: 7, total: 8 });
    expect((await units(id))[6]).toEqual({ i: 6, tries: 2, label: 'second', mode: 'type' });
  });
});

describe('Từng đơn vị', () => {
  const lines = (docOf('60133').body as { items: { accept: string[] }[] }).items.map((i) => i.accept[0] as string);
  it('60133: máy chủ giữ thứ tự câu, ghi cách nhập thật, câu cuối có card kết thúc', async () => {
    const id = await start('60133');
    expect((await post(id, 'unit', { item: 1, answer: lines[1], mode: 'type' })).status).toBe(400);
    const bad = await post(id, 'unit', { item: 0, answer: 'I do usually my homework', mode: 'speak' });
    expect(bad.json).toMatchObject({ ok: false, label: null, step: { item: 0, tryNo: 2 }, finish: null });
    expect(bad.text).not.toMatch(PRIVATE);
    const good = await post(id, 'unit', { item: 0, answer: lines[0], mode: 'type' });
    expect(good.json).toMatchObject({ ok: true, label: 'second', step: null, finish: null });
    expect(good.text).not.toMatch(PRIVATE);
    expect((await post(id, 'unit', { item: 0, answer: lines[0], mode: 'type' })).status).toBe(400);
    let last;
    for (const i of [1, 2, 3]) last = await post(id, 'unit', { item: i, answer: lines[i], mode: 'speak' });
    expect(last?.json.finish).toMatchObject({ firstCount: 3, total: 4 });
    expect(last?.json.finish.items[0].why).toBeTruthy();
    expect((await units(id)).map((u) => u.mode)).toEqual(['type', 'speak', 'speak', 'speak']);
  });
  it('sai khuôn hoặc của người khác: 404; giáo viên 403; chưa đăng nhập 401; thiếu cách nhập 400', async () => {
    const id = await start('60133');
    const body = { item: 0, answer: lines[0], mode: 'type' };
    expect((await post(id, 'first', { answers: ['x'] })).status).toBe(404);
    expect((await post(id, 'unit', body, binh)).status).toBe(404);
    const gv = (await h.login('giaovien', 'giao-vien-2026-x')).cookie;
    expect((await post(id, 'unit', body, gv)).status).toBe(403);
    expect((await h.call('POST', `/api/attempts/${id}/unit`, { body })).status).toBe(401);
    expect((await post(id, 'unit', { item: 0, answer: 'x' })).status).toBe(400);
    const batch = await start('60164');
    expect((await post(batch, 'unit', body)).status).toBe(404);
  });
});
