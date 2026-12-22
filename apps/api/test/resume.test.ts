// Mở tiếp bài làm dở khi vào lại App (Spec 4.5, B2): GET /api/attempts/current.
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

const matrix = docOf('60113').body as { labels: string[]; items: { key: string }[]; fullLines: string[] };
const keys = matrix.items.map((i) => i.key);
const wrong = keys.map((k) => matrix.labels.find((l) => l !== k) as string);
const current = (cookie = an) => h.call('GET', '/api/attempts/current', { cookie });
const start = async (code: string) => (await h.call('POST', '/api/attempts', { cookie: an, body: { code } })).json.attemptId as string;
const post = (id: string, what: string, body: unknown) => h.call('POST', `/api/attempts/${id}/${what}`, { cookie: an, body });

describe('bài làm dở', () => {
  it('chưa có lượt nào, hoặc mở bài mà chưa nộp gì: null', async () => {
    expect((await current()).json).toEqual({ attempt: null });
    await start('60113');
    expect((await current()).json).toEqual({ attempt: null });
  });

  it('đã nộp lượt đầu: trả bài và phần đã nộp, không có đáp án; làm tiếp trên chính lượt đó', async () => {
    const id = await start('60113');
    const first = await post(id, 'first', { answers: wrong });
    const r = await current();
    expect(r.json.attempt).toMatchObject({ attemptId: id, open: { status: 'ready', task: { code: '60113' } }, progress: { flow: 'batch', results: first.json.results, step: first.json.step } });
    expect(r.text).not.toMatch(/"(key|h|fullLines|script)"/);
    for (const line of matrix.fullLines) expect(r.text).not.toContain(line);
    expect((await post(id, 'repair', { item: 0, answer: keys[0] })).json.ok).toBe(true);
    expect((await current()).json.attempt.progress.fixed[0]).toBe(keys[0]);
  });

  it('chỉ thấy bài của chính mình; giáo viên 403; chưa đăng nhập 401', async () => {
    expect((await current(binh)).json).toEqual({ attempt: null });
    const gv = (await h.login('giaovien', 'giao-vien-2026-x')).cookie;
    expect((await current(gv)).status).toBe(403);
    expect((await h.call('GET', '/api/attempts/current')).status).toBe(401);
  });

  it('bài bị ẩn thì không hỏi làm tiếp', async () => {
    await h.d1.prepare("UPDATE task SET status = 'draft' WHERE code = '60113'").run();
    expect((await current()).json).toEqual({ attempt: null });
    await h.d1.prepare("UPDATE task SET status = 'published' WHERE code = '60113'").run();
    expect((await current()).json.attempt).not.toBeNull();
  });

  it('chuyển sang mã khác thì bài cũ bị bỏ như trước', async () => {
    await start('60121');
    expect((await current()).json).toEqual({ attempt: null });
  });

  it('bài từng câu: câu chưa đạt gần nhất và gợi ý, không có câu đúng', async () => {
    const id = await start('60133');
    const r = await post(id, 'unit', { item: 0, answer: 'Not this one', mode: 'type' });
    const cur = await current();
    expect(cur.json.attempt.progress).toEqual({ flow: 'sequence', done: [], step: r.json.step, last: { answer: 'Not this one' } });
    expect(cur.text).not.toMatch(/"(accept|key|h|fullLine)"/);
  });
});
