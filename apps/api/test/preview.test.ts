// Xem trước (luật 5): chạy trọn bài ở cả 14 dạng mà không ghi lượt làm; thử câu và sinh lời sửa.
import type { Finish, RepairStep } from '@gsec/content';
import { newTask, setPath, type PreviewStep, type TaskDoc } from '@gsec/content/private';
import { count } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { createHarness, docOf, type Harness } from './helpers/api';

let h: Harness;
let admin = '';

beforeAll(async () => {
  h = await createHarness();
  await h.user('admin', 'quantri', 'quan-tri-vien-2026');
  admin = (await h.login('quantri', 'quan-tri-vien-2026')).cookie;
});
afterAll(async () => h.dispose());

/** Phiên xem trước như console giữ: gửi lại trạng thái của bước trước. */
async function session(doc: TaskDoc) {
  let state: unknown = null;
  const step = async (s: PreviewStep) => {
    const r = await h.call('POST', '/api/admin/preview', { cookie: admin, body: { doc, state, step: s } });
    expect(r.status, `${doc.code} ${s.do} ${r.text}`).toBe(200);
    state = r.json.state;
    return r.json.reply as { finish?: Finish | null; step?: RepairStep | null; status?: string };
  };
  expect((await step({ do: 'open' })).status).toBe('ready');
  return step;
}

/** Đi từng đơn vị: gửi câu trả lời, chưa đạt tới khi có lối ra thì bỏ qua. */
async function walk(doc: TaskDoc, answers: string[]): Promise<Finish> {
  const step = await session(doc);
  for (const [item, answer] of answers.entries()) {
    const r = await step({ do: 'unit', item, answer, mode: 'type' });
    const last = r.finish ?? (r.step ? (await step({ do: 'keep', item, unchecked: true, answer, mode: 'type' })).finish : null);
    if (last) return last;
  }
  throw new Error(`${doc.code} chưa kết thúc`);
}

describe('xem trước', () => {
  it('khuôn Cả bài: sai một câu, sửa đúng, tới card kết thúc có script', async () => {
    const doc = docOf('60111') as Extract<TaskDoc, { form: 'choose.matrix' }>;
    const step = await session(doc);
    const keys = doc.body.items.map((i) => i.key);
    const r = await step({ do: 'first', answers: [keys[0] === 'a' ? 'b' : 'a', ...keys.slice(1)] });
    expect(r.step).toMatchObject({ item: 0 });
    const end = await step({ do: 'repair', item: 0, answer: keys[0] as string });
    expect(end.finish).toMatchObject({ kind: 'scored', next: null, unitDone: false, total: keys.length });
    expect(end.finish?.script?.length).toBeGreaterThan(0);
  });

  it('sắp xếp, điền chỗ trống, biểu mẫu, không khóa', async () => {
    const order = docOf('60164') as Extract<TaskDoc, { form: 'order.label' }>;
    const places = order.body.groups.flatMap((g) => g.key.slice(g.fixedFirst ? 1 : 0));
    expect((await (await session(order))({ do: 'first', answers: places })).finish).toBeTruthy();
    const blanks = docOf('60131') as Extract<TaskDoc, { form: 'short.blanks' }>;
    expect((await (await session(blanks))({ do: 'first', answers: blanks.body.items.map((i) => i.accept.map((a) => a[0] as string)) })).finish).toBeTruthy();
    const form = docOf('60175') as Extract<TaskDoc, { form: 'open.form' }>;
    expect((await (await session(form))({ do: 'first', answers: form.body.fields.map(() => 'one, two and three'), unchecked: true })).finish?.kind).toBe('open');
    const pick = docOf('60186') as Extract<TaskDoc, { form: 'choose.noKey' }>;
    expect(await (await session(pick))({ do: 'save', choice: pick.body.options[0] as string })).toMatchObject({ kind: 'saved' });
  });

  it('khuôn Từng đơn vị: câu có khóa, khóa mềm, AI giả lập', async () => {
    const pieces = docOf('60163') as Extract<TaskDoc, { form: 'order.pieces' }>;
    expect((await walk(pieces, pieces.body.items.map((i) => i.key))).kind).toBe('scored');
    const sentence = docOf('60133') as Extract<TaskDoc, { form: 'short.sentence' }>;
    expect((await walk(sentence, sentence.body.items.map((i) => i.accept[0] as string))).kind).toBe('scored');
    const dialog = docOf('60145') as Extract<TaskDoc, { form: 'open.dialog' }>;
    expect(await walk(dialog, dialog.body.questions.map((q) => q.model))).toBeTruthy();
    const ask = docOf('60146') as Extract<TaskDoc, { form: 'open.ask' }>;
    expect(await walk(ask, ask.body.fields.map((f) => f.model))).toBeTruthy();
    const write = docOf('60115') as Extract<TaskDoc, { form: 'open.write' }>;
    const done = await walk(write, write.body.frames.map(() => 'My best friend is Nam and we like football.'));
    expect(done.saved?.code).toBe('60116');
    expect((await walk(docOf('60165'), ['I study at Le Loi School. It is in Hue. It has a library. Students can read. I like it.'])).kind).toBe('open');
    expect((await walk(docOf('60116'), ['My friend is Nam. He is kind.', 'Yes, he likes music.'])).kind).toBe('open');
  });

  it('nói theo mẫu: điểm giả lập của người soạn, đọc lại thì tăng', async () => {
    const doc = docOf('60125');
    const step = await session(doc);
    const units = (doc.body as { units: unknown[] }).units.length;
    let finish: Finish | null | undefined;
    for (let item = 0; item < units; item++) {
      for (let tries = 0; tries < 6; tries++) {
        const r = (await step({ do: 'read', item })) as { ok?: boolean; finish?: Finish | null };
        finish = r.finish;
        if (r.ok) break;
      }
    }
    expect(finish).toMatchObject({ kind: 'scale', simulated: true });
  });

  it('chữ ghi đè của bài hiện ngay; bài còn lỗi cấu trúc và bước sai khuôn: 400; không ghi lượt làm, không ghi nhật ký AI', async () => {
    const doc = { ...docOf('60113'), overrides: { texts: { 'common.submit': 'Gửi thử' } } } as TaskDoc;
    const open = (d: unknown, step: PreviewStep = { do: 'open' }) => h.call('POST', '/api/admin/preview', { cookie: admin, body: { doc: d, state: null, step } });
    expect((await open(doc)).json.reply.texts['common.submit']).toBe('Gửi thử');
    expect((await open(newTask('repeat', '99811'))).status).toBe(200);
    expect((await open(setPath(doc, 'body.items', []))).json.issues.length).toBeGreaterThan(0);
    expect((await open(doc, { do: 'read', item: 0 })).status).toBe(400);
    expect((await open(doc, { do: 'first', answers: ['a'] })).status).toBe(400);
    expect((await h.db.select({ n: count() }).from(schema.attempt))[0]?.n).toBe(0);
    expect((await h.db.select({ n: count() }).from(schema.aiLog))[0]?.n).toBe(0);
  });
});

describe('thử câu, sinh lời sửa', () => {
  it('thử câu cho thấy cụm khớp của từng nhóm', async () => {
    const r = await h.call('POST', '/api/admin/try-phrases', { cookie: admin, body: { text: "It's in Da Nang.", groups: [['is near', 'is in'], ['library']] } });
    expect(r.json.hits).toEqual(['is in', null]);
  });

  it('sinh đủ lời sửa, ghi nhật ký không có nội dung bài; dịch vụ tắt 503, hết hạn mức 429', async () => {
    const body = { items: [{ prompt: 'My school is in ___.', expect: [{ label: 'Place', phrases: ['is in'] }] }] };
    const ask = () => h.call('POST', '/api/admin/corrections', { cookie: admin, body });
    expect((await ask()).json.corrections).toHaveLength(1);
    const log = await h.db.query.aiLog.findFirst();
    expect(log).toMatchObject({ role: 'ai', anonId: 'authoring', output: { suggested: 1 } });
    expect(JSON.stringify(log)).not.toContain('My school');
    const set = (key: string, value: unknown) => h.db.insert(schema.settings).values({ key, value, updatedAt: 1 }).onConflictDoUpdate({ target: schema.settings.key, set: { value } });
    await set('services', { ai: 'off' });
    expect((await ask()).status).toBe(503);
    await set('services', {});
    await set('limits', { aiPerDay: 1 });
    expect((await ask()).status).toBe(429);
  });
});
