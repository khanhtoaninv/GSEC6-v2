// Nói theo mẫu và Khóa mềm qua API (Kế hoạch v2 12.3 bước 3.7, 3.8): chấm phát âm giả lập, bỏ qua, không lộ chữ luyện đọc.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { SETTING_LIMITS, SETTING_SERVICES } from '../src/domain/settings';
import { createHarness, docOf, type Harness } from './helpers/api';
import { wavOf } from './helpers/wav';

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
beforeEach(async () => {
  h.resetLimiter();
  await h.db.delete(schema.settings);
  await h.db.delete(schema.aiLog);
});

const set = (key: string, value: unknown) => h.db.insert(schema.settings).values({ key, value, updatedAt: 1 });
const start = async (code: string) => (await h.call('POST', '/api/attempts', { cookie: an, body: { code } })).json.attemptId as string;
const read = (id: string, item: number | string, ms = 1000, cookie = an) => h.call('POST', `/api/attempts/${id}/read?item=${item}`, { raw: wavOf(ms), cookie });
const post = (id: string, what: string, body: unknown, cookie = an) => h.call('POST', `/api/attempts/${id}/${what}`, { cookie, body });
const row = (id: string) => h.d1.prepare('SELECT state, rev, status, result FROM attempt WHERE id = ?').bind(id).first<{ state: string; rev: number; status: string; result: string }>();
const wordsOf = (code: string) => (docOf(code).body as { units: { text: string }[] }).units.map((u) => u.text);

describe('POST /read', () => {
  it.each(['60124', '60125', '60126'])('%s chạy trọn: chữ luyện đọc chỉ có ở card kết thúc', async (code) => {
    const lines = wordsOf(code);
    const open = await h.call('GET', `/api/tasks/${code}`, { cookie: an });
    expect(open.json.status).toBe('ready');
    const seen = [open.text];
    const id = await start(code);
    let r = { json: {} as Record<string, any>, text: '' }; // eslint-disable-line @typescript-eslint/no-explicit-any -- thân JSON, test tự kiểm
    for (let i = 0; i < lines.length; i++) {
      do {
        r = await read(id, i);
        if (!r.json.finish) seen.push(r.text);
      } while (!r.json.ok);
    }
    for (const s of seen) {
      expect(s).not.toMatch(/"(text|sim|tips|sounds|fullLine)":/);
      // Từ đơn có thể nằm trong mẹo âm ("staaart") nên chỉ dò câu và dòng.
      if (code !== '60124') for (const line of lines) expect(s).not.toContain(line);
    }
    expect(r.json.finish).toMatchObject({ kind: 'scale', simulated: true, total: lines.length });
    expect(r.json.finish).not.toHaveProperty('script');
    expect(r.json.finish.items.map((x: { fullLine: string }) => x.fullLine)).toEqual(lines);
    expect(JSON.parse((await row(id))?.result ?? '{}')).toMatchObject({ kind: 'scale', average: r.json.finish.average });
  });

  it('60124: điểm giả lập theo người soạn, đọc lại cộng 12; nhật ký có điểm, không có chữ luyện đọc', async () => {
    const id = await start('60124');
    expect((await read(id, 0)).json).toMatchObject({ ok: true, score: 88, label: 'first', simulated: true });
    await read(id, 1);
    const bad = await read(id, 2);
    expect(bad.json).toMatchObject({ ok: false, score: 62, label: null, step: { item: 2, tryNo: 2, exit: false, hint: expect.stringContaining('/ɑː/') } });
    expect((await read(id, 2)).json).toMatchObject({ ok: true, score: 74, label: 'second' });
    const logs = await h.db.select().from(schema.aiLog);
    expect(logs).toHaveLength(4);
    expect(logs[2]).toMatchObject({ role: 'pronunciation', status: 'ok', output: { score: 62, audioMs: 1000 } });
    expect(JSON.stringify(logs)).not.toContain('start');
  });

  it('dịch vụ tắt 503, hết thời lượng 429: trạng thái nguyên vẹn; Move on ngay thì nhãn Not checked', async () => {
    await set(SETTING_SERVICES, { pronunciation: 'off' });
    const id = await start('60125');
    const before = await row(id);
    expect((await read(id, 0)).json.error).toBe('service_down');
    await h.db.delete(schema.settings);
    await set(SETTING_LIMITS, { audioSecondsPerDay: 1 });
    expect((await read(id, 0, 1500)).json.error).toBe('rate_limited');
    expect(await row(id)).toEqual(before);
    expect((await post(id, 'keep', { item: 0 })).status).toBe(400);
    expect((await post(id, 'keep', { item: 0, unchecked: true })).json).toEqual({ item: 0, label: 'notChecked', finish: null });
    for (const item of [1, 2]) await post(id, 'keep', { item, unchecked: true });
    const last = await post(id, 'keep', { item: 3, unchecked: true });
    expect(last.json.finish.items).toHaveLength(4);
    expect(last.json.finish).not.toHaveProperty('average');
    expect((await row(id))?.status).toBe('finished');
  });

  it('thể thức và quyền: sai đơn vị, quá 30 giây, không phải WAV 400; dạng khác, học sinh khác 404; 401, 403', async () => {
    const id = await start('60125');
    for (const item of [1, '', 'x']) expect((await read(id, item)).status).toBe(400);
    expect((await read(id, 0, 31_000)).status).toBe(400);
    expect((await h.call('POST', `/api/attempts/${id}/read?item=0`, { raw: new Uint8Array(100), cookie: an })).status).toBe(400);
    expect((await h.call('POST', `/api/attempts/${id}/transcribe?item=0`, { raw: wavOf(1000), cookie: an })).status).toBe(404);
    expect((await post(id, 'unit', { item: 0, answer: 'Our art class starts at nine.', mode: 'type' })).status).toBe(404);
    expect((await read(id, 0, 1000, binh)).status).toBe(404);
    expect((await post(id, 'keep', { item: 0, unchecked: true }, binh)).status).toBe(404);
    const gv = (await h.login('giaovien', 'giao-vien-2026-x')).cookie;
    for (const [cookie, status] of [['', 401], [gv, 403]] as const) {
      expect((await read(id, 0, 1000, cookie)).status).toBe(status);
      expect((await post(id, 'keep', { item: 0 }, cookie)).status).toBe(status);
    }
    const typed = await start('60133');
    expect((await read(typed, 0)).status).toBe(404);
    expect((await post(typed, 'keep', { item: 0, unchecked: true })).status).toBe(404);
  });

  it('hai lần gửi cùng lúc: mỗi lần được nhận tính đúng một lượt, lần còn lại 409', async () => {
    const id = await start('60126');
    await read(id, 0);
    const res = await Promise.all([1, 2, 3, 4].map(() => read(id, 1)));
    const ok = res.filter((r) => r.status === 200).length;
    expect(ok).toBeGreaterThan(0);
    // Gửi trùng sau khi đơn vị đã đạt thì sai thứ tự (400).
    for (const r of res) expect([200, 400, 409]).toContain(r.status);
    const s = JSON.parse((await row(id))?.state ?? '{}') as { log: unknown[][] };
    expect(s.log[1]).toHaveLength(ok);
  });
});

describe('Khóa mềm', () => {
  it('60145: câu mẫu và từ khóa không lộ trước khi Move on; lần thứ ba mới được bỏ qua', async () => {
    const open = await h.call('GET', '/api/tasks/60145', { cookie: an });
    expect(open.text).not.toMatch(/"(model|keywords|h)":/);
    const id = await start('60145');
    const short = await post(id, 'unit', { item: 0, answer: 'Nam', mode: 'speak' });
    expect(short.json).toMatchObject({ ok: false, note: 'short', step: { tryNo: 2, exit: false } });
    expect(short.text).not.toContain('His name is Nam.');
    expect((await post(id, 'keep', { item: 0, unchecked: true })).status).toBe(400);
    for (const answer of ['I do not know him', 'His name is Minh']) await post(id, 'unit', { item: 0, answer, mode: 'type' });
    expect((await post(id, 'keep', { item: 1 })).status).toBe(400);
    expect((await post(id, 'keep', { item: 0 })).json).toEqual({ item: 0, label: 'practise', example: 'His name is Nam.', finish: null });
    for (const [item, answer] of [[1, "He's in class six A."], [2, 'His favourite subject is English.'], [3, 'He plays football after school.']] as const) {
      const r = await post(id, 'unit', { item, answer, mode: 'type' });
      expect(r.json.ok).toBe(true);
      if (item === 3) expect(r.json.finish).toMatchObject({ kind: 'scored', firstCount: 3, total: 4 });
    }
  });

  it('60146: câu trả lời của Coach chỉ gửi sau khi câu hỏi đạt', async () => {
    const answers = (docOf('60146').body as { fields: { answer: string }[] }).fields.map((f) => f.answer);
    const open = await h.call('GET', '/api/tasks/60146', { cookie: an });
    const id = await start('60146');
    const bad = await post(id, 'unit', { item: 0, answer: 'Tell me about her', mode: 'type' });
    for (const s of [open.text, bad.text]) for (const a of answers) expect(s).not.toContain(a);
    const good = await post(id, 'unit', { item: 0, answer: "What's her name?", mode: 'type' });
    expect(good.json).toMatchObject({ ok: true, label: 'second', reply: answers[0] });
    for (const a of answers.slice(1)) expect(good.text).not.toContain(a);
  });
});
