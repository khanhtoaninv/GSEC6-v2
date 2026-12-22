// Bài mở do AI xét qua API (Kế hoạch v2 12.3 bước 3.9–3.11): câu, đoạn, biểu mẫu, Study with AI và dữ liệu liên kết.
import { eq } from 'drizzle-orm';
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
  await h.user('student', 'an', 'hocsinh-an-1', { fullName: 'Nguyễn Văn Bảo' });
  await h.user('student', 'binh', 'hocsinh-binh-1');
  an = (await h.login('an', 'hocsinh-an-1')).cookie;
  binh = (await h.login('binh', 'hocsinh-binh-1')).cookie;
});
afterAll(async () => h.dispose());
beforeEach(async () => {
  h.resetLimiter();
  await h.db.delete(schema.settings);
  await h.db.delete(schema.aiLog);
  await h.db.delete(schema.storedContent);
});

const set = (key: string, value: unknown) => h.db.insert(schema.settings).values({ key, value, updatedAt: 1 });
const start = async (code: string, cookie = an, reset = false) => (await h.call('POST', '/api/attempts', { cookie, body: { code, reset } })).json.attemptId as string;
const post = (id: string, what: string, body: unknown, cookie = an) => h.call('POST', `/api/attempts/${id}/${what}`, { cookie, body });
const unit = (id: string, item: number, answer: string, mode = 'type') => post(id, 'unit', { item, answer, mode });
const say = (id: string, item: number, ms = 1000) => h.call('POST', `/api/attempts/${id}/transcribe?item=${item}`, { raw: wavOf(ms), cookie: an });
const open = (code: string, cookie = an) => h.call('GET', `/api/tasks/${code}`, { cookie });
const row = (id: string) => h.d1.prepare('SELECT state, rev, status, result FROM attempt WHERE id = ?').bind(id).first<{ state: string; rev: number; status: string; result: string }>();
const logs = () => h.db.select().from(schema.aiLog);
/** Phần riêng không được lộ trước card kết thúc. */
const PRIVATE = /"(rules|phrases|keywords|correction|rubric|aiInstructions|schools|role|example|message|sound|score)":/;

const SENTENCES = ['My school is big.', 'In my school bag, I have a pen.', 'I also have a ruler.', 'I feel happy at school.'];
async function write60115(cookie = an) {
  const id = await start('60115', cookie);
  let r = await post(id, 'unit', { item: 0, answer: SENTENCES[0], mode: 'type' }, cookie);
  for (const i of [1, 2, 3]) r = await post(id, 'unit', { item: i, answer: SENTENCES[i], mode: 'type' }, cookie);
  return r;
}

describe('viết theo khung và đoạn văn', () => {
  it('60115: chưa đạt thì có gợi ý và được giữ ngay; card kết thúc ghi mã nhận, không có số điểm; không lộ phần riêng', async () => {
    const first = await open('60115');
    expect(first.json).toMatchObject({ status: 'ready', aiSimulated: true });
    expect(first.json).not.toHaveProperty('source');
    const id = await start('60115');
    expect((await post(id, 'keep', { item: 0 })).status).toBe(400);
    const bad = await unit(id, 0, 'Big school');
    expect(bad.json).toMatchObject({ ok: false, label: null, step: { tryNo: 2, exit: true, canRetry: true, hint: expect.stringContaining('My school is') } });
    for (const s of [first.text, bad.text]) expect(s).not.toMatch(PRIVATE);
    expect((await post(id, 'keep', { item: 0 })).json).toEqual({ item: 0, label: 'kept', answer: 'Big school', finish: null });
    for (const i of [1, 2]) await unit(id, i, SENTENCES[i] as string);
    const end = await unit(id, 3, SENTENCES[3] as string);
    expect(end.json.finish).toMatchObject({ kind: 'open', saved: { count: 4, code: '60116' } });
    expect(end.json.finish).not.toHaveProperty('criteria');
    expect(end.text).not.toMatch(/"(score|average)"/);
    expect((await row(id))?.status).toBe('finished');
  });

  it('60165: từng tiêu chí có hay thiếu; đoạn dài tới 1.200 ký tự, câu 60115 chỉ 300', async () => {
    const id = await start('60165');
    const r = await unit(id, 0, 'I like my school.');
    expect(r.json).toMatchObject({ ok: false, met: [false, false, true] });
    expect(r.text).not.toMatch(PRIVATE);
    expect((await unit(id, 0, 'x'.repeat(1201))).status).toBe(400);
    const full = `I study at Le Loi Secondary School. It's in Da Nang. It has a library. Students can read there. I like it. ${'Good. '.repeat(100)}`;
    const end = await unit(id, 0, full);
    expect(end.json.finish).toMatchObject({ kind: 'open', saved: { count: 1, code: '60166' }, criteria: [{ label: 'improved' }, { label: 'improved' }, { label: 'ready' }] });
    expect(JSON.parse((await row(id))?.result ?? '{}').criteria).toHaveLength(3);
    const short = await start('60115');
    expect((await unit(short, 0, `My school is ${'x'.repeat(300)}`)).status).toBe(400);
  });

  it('AI tắt 503, hết lượt 429: trạng thái nguyên vẹn, trả lại lượt; giữ bài chưa chấm thì nhãn Not checked và vẫn được lưu', async () => {
    await set(SETTING_SERVICES, { ai: 'off' });
    expect((await open('60165')).json.aiSimulated).toBe(false);
    const id = await start('60165');
    const before = await row(id);
    expect((await unit(id, 0, 'My school.')).json.error).toBe('service_down');
    await h.db.delete(schema.settings);
    await set(SETTING_LIMITS, { aiPerTask: 0 });
    expect((await unit(id, 0, 'My school.')).json.error).toBe('rate_limited');
    expect(await row(id)).toEqual(before);
    expect((await post(id, 'keep', { item: 0, unchecked: true })).status).toBe(400);
    const r = await post(id, 'keep', { item: 0, unchecked: true, answer: 'My school.', mode: 'speak' });
    expect(r.json).toMatchObject({ label: 'notChecked', answer: 'My school.', finish: { criteria: [{ label: 'notChecked' }, { label: 'notChecked' }, { label: 'notChecked' }] } });
    expect((await open('60166')).json.source).toMatchObject({ saved: true, lines: [{ text: 'My school.' }] });
  });

  it('sau 3 lần sửa không gọi AI nữa; nhật ký không có tên học sinh', async () => {
    const id = await start('60115');
    for (let i = 0; i < 4; i++) await unit(id, 0, `My name is Nguyễn Văn Bảo ${i}`);
    expect((await unit(id, 0, SENTENCES[0] as string)).status).toBe(400);
    const all = await logs();
    expect(all).toHaveLength(4);
    expect(all[0]).toMatchObject({ role: 'ai', status: 'ok', output: { criteria: [{ id: 'c1', met: false }] } });
    expect(JSON.stringify(all)).not.toMatch(/Bảo|Nguyễn/);
  });
});

describe('biểu mẫu', () => {
  const card = ['Pine Hill School', 'It has a smart board', 'It is quiet.', 'play basketball'];

  it('60154: chỉ nhắc dòng sai trường; sửa hoặc giữ; lưu "nhãn: nội dung" cho 60155', async () => {
    const seen = await open('60154');
    const id = await start('60154');
    const r = await post(id, 'first', { answers: card });
    expect(r.json).toMatchObject({ results: [{ ok: true }, { ok: false }, { ok: true }, { ok: true }], step: { item: 1, canRetry: true, hint: expect.stringContaining('Pine Hill School') }, finish: null });
    for (const s of [seen.text, r.text]) expect(s).not.toMatch(PRIVATE);
    expect((await post(id, 'keep', { item: 2 })).status).toBe(400);
    const again = await post(id, 'repair', { item: 1, answer: 'It has eleven classes' });
    expect(again.json).toMatchObject({ ok: false, step: { tryNo: 3 } });
    const end = await post(id, 'keep', { item: 1 });
    expect(end.json).toMatchObject({ label: 'kept', step: null, finish: { kind: 'open', saved: { count: 4, code: '60155' }, items: [{ label: 'ready' }, { label: 'kept', prompt: 'Reason 1: one fact from the text' }, {}, {}] } });
    // Dòng sửa của "fact" chấm bằng quy tắc nên chỉ lần nộp cả thẻ gọi AI.
    expect(await logs()).toHaveLength(1);
    expect((await open('60155')).json.source).toEqual({
      code: '60154',
      saved: true,
      lines: ['The school I choose', 'Reason 1: one fact from the text', 'Reason 2: why it is good for me', 'One activity I would like to do'].map((label, i) => ({ label, text: i === 1 ? 'It has eleven classes' : card[i] })),
    });
  });

  it('mic từng dòng: dòng chữ được, dòng lựa chọn không; sau khi nộp chỉ dòng đang sửa', async () => {
    const id = await start('60154');
    expect((await say(id, 1)).json).toEqual({ text: '', simulated: true });
    for (const i of [0, 9]) expect((await say(id, i)).status).toBe(400);
    await post(id, 'first', { answers: card });
    expect((await say(id, 1)).status).toBe(200);
    expect((await say(id, 2)).status).toBe(400);
  });

  it('AI tắt: nộp báo 503; xin nộp chưa chấm thì dòng cần AI ghi Not checked, quy tắc vẫn chạy', async () => {
    await set(SETTING_SERVICES, { ai: 'off' });
    const id = await start('60175');
    const answers = ['Rainbow School', 'near the sea', 'international', 'library and garden', 'draw', 'help friends', 'fun'];
    expect((await post(id, 'first', { answers })).json.error).toBe('service_down');
    const r = await post(id, 'first', { answers, unchecked: true });
    expect(r.json.results.filter((x: { ok: boolean }) => !x.ok).map((x: { n: number }) => x.n)).toEqual([4]);
    const end = await post(id, 'repair', { item: 3, answer: 'library, garden, gym' });
    expect(end.json.finish.items.map((x: { label: string }) => x.label)).toEqual(['notChecked', 'notChecked', 'notChecked', 'improved', 'notChecked', 'notChecked', 'notChecked']);
  });
});

describe('Study with AI', () => {
  it('60116: micro → chữ; điểm phát âm giữ ở máy chủ; hai câu hỏi, bốn tiêu chí chỉ có nhãn', async () => {
    const seen = await open('60116');
    const id = await start('60116');
    const heard = await say(id, 0, 45_000);
    expect(heard.json).toEqual({ text: '', simulated: true });
    expect(JSON.parse((await row(id))?.state ?? '{}').sound).toBe(80);
    const one = await unit(id, 0, 'My school is big. I like it.', 'speak');
    expect(one.json).toMatchObject({ ok: true, label: 'ready', finish: null });
    await say(id, 1);
    const end = await unit(id, 1, 'I like the library.', 'speak');
    expect(end.json.finish.criteria.map((c: { label: string }) => c.label)).toEqual(['ready', 'ready', 'ready', 'ready']);
    expect(end.json.finish).not.toHaveProperty('saved');
    for (const s of [seen.text, heard.text, one.text, end.text]) expect(s).not.toMatch(/"(score|sound|average|rubric|aiInstructions)":/);
    // 45 giây cắt làm hai đoạn chấm phát âm; câu hỏi thêm không chấm phát âm.
    const roles = (await logs()).map((l) => l.role);
    expect(roles.filter((r) => r === 'pronunciation')).toHaveLength(2);
    expect(roles.filter((r) => r === 'stt')).toHaveLength(2);
  });

  it('một bản thu chỉ trừ thời lượng một lần; phát âm lỗi thì vẫn xét được bài, riêng phát âm Not checked', async () => {
    await set(SETTING_LIMITS, { audioSecondsPerDay: 10 });
    await set(SETTING_SERVICES, { pronunciation: 'off' });
    const id = await start('60116');
    expect((await say(id, 0, 10_000)).status).toBe(200);
    expect((await say(id, 0, 1000)).json.error).toBe('rate_limited');
    await unit(id, 0, 'My school is big.', 'speak');
    const end = await unit(id, 1, 'The library.', 'type');
    expect(end.json.finish.criteria.map((c: { label: string }) => c.label)).toEqual(['ready', 'ready', 'notChecked', 'ready']);
  });
});

describe('dữ liệu liên kết (Spec 3.3)', () => {
  const demo = (code: string) => (docOf(code).body as { demoNotes: string[] }).demoNotes;

  it('chưa làm mã nguồn thì Demo notes; làm xong thì bài của chính mình; học sinh khác không thấy', async () => {
    expect((await open('60116')).json.source).toEqual({ code: '60115', saved: false, lines: demo('60116').map((text) => ({ text })) });
    await write60115();
    expect((await open('60116')).json.source).toEqual({ code: '60115', saved: true, lines: SENTENCES.map((text) => ({ text })) });
    expect((await open('60116', binh)).json.source.saved).toBe(false);
  });

  it('thẻ mẫu tách nhãn ở dấu hai chấm cuối; mở bài không có mã nguồn thì không có source', async () => {
    const { lines } = (await open('60155')).json.source as { lines: { label: string; text: string }[] };
    expect(lines[1]).toEqual({ label: 'Reason 1: one fact from the text', text: 'Students learn many subjects in English.' });
    expect((await open('60113')).json).not.toHaveProperty('source');
  });

  it('làm lại thì thay bản cũ, mở lại chưa xong thì bản cũ còn; Reset mới xóa', async () => {
    await write60115();
    await write60115();
    expect(await h.db.select().from(schema.storedContent)).toHaveLength(1);
    await start('60115');
    expect((await open('60116')).json.source.saved).toBe(true);
    await write60115(binh);
    await start('60115', an, true);
    expect((await open('60116')).json.source.saved).toBe(false);
    expect((await open('60116', binh)).json.source.saved).toBe(true);
  });

  it('bản lưu hỏng thì dùng ghi chú mẫu', async () => {
    await write60115();
    const [saved] = await h.db.select().from(schema.storedContent);
    await h.db.update(schema.storedContent).set({ content: { x: 1 } }).where(eq(schema.storedContent.id, saved?.id ?? ''));
    expect((await open('60116')).json.source.saved).toBe(false);
  });

  it('gửi trùng câu cuối: chỉ một lần được ghi', async () => {
    const id = await start('60165');
    const text = "I study at Le Loi School. It's in Da Nang. It has a library. Students can read there. I like it.";
    const res = await Promise.all([1, 2, 3].map(() => unit(id, 0, text)));
    expect(res.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await h.db.select().from(schema.storedContent)).toHaveLength(1);
  });
});
