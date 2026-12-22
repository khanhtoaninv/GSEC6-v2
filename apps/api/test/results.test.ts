// Kết quả lớp cho giáo viên: tiến độ, câu sai nhiều, chi tiết học sinh (Spec 10.4; Q2, Q3 của GĐ4; B7).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { answersOf, summaryOf } from '../src/domain/results';
import { createHarness, docOf, type Harness } from './helpers/api';

let h: Harness;
let teacher = '';
let classId = '';
const student: Record<string, { id: string; cookie: string }> = {};

const get = (path: string) => h.call('GET', path, { cookie: teacher });

/** Làm trọn 60113 với danh sách câu cố ý sai ở lần đầu. */
async function do60113(who: string, wrong: number[]) {
  const d = docOf('60113');
  const body = d.body as { items: { key: string }[]; labels: string[] };
  const cookie = student[who]?.cookie as string;
  const id = (await h.call('POST', '/api/attempts', { cookie, body: { code: '60113' } })).json.attemptId as string;
  const answers = body.items.map((it, i) => (wrong.includes(i) ? (body.labels.find((l) => l !== it.key) as string) : it.key));
  let r = await h.call('POST', `/api/attempts/${id}/first`, { cookie, body: { answers } });
  while (!r.json.finish) {
    const item = r.json.step.item as number;
    r = await h.call('POST', `/api/attempts/${id}/repair`, { cookie, body: { item, answer: body.items[item]?.key } });
  }
  return id;
}

beforeAll(async () => {
  h = await createHarness();
  await h.user('teacher', 'co-lan', 'giao-vien-lan-1', { fullName: 'Cô Lan' });
  teacher = (await h.login('co-lan', 'giao-vien-lan-1')).cookie;
  classId = (await h.call('POST', '/api/classes', { cookie: teacher, body: { name: '6A', grade: 6 } })).json.id;
  const code = (await get(`/api/classes/${classId}`)).json.joinCode;
  for (const [name, fullName] of [['an', 'Nguyễn Văn An'], ['binh', 'Lê Bình'], ['ngoai', 'Người Ngoài']] as const) {
    const id = await h.user('student', name, `hocsinh-${name}-1`, { fullName });
    student[name] = { id, cookie: (await h.login(name, `hocsinh-${name}-1`)).cookie };
  }
  // An làm bài trước khi vào lớp: giáo viên vẫn thấy (Q2).
  await do60113('an', [0, 1]);
  for (const name of ['an', 'binh']) await h.call('POST', '/api/my/classes/join', { cookie: student[name]?.cookie as string, body: { code } });
});
afterAll(async () => h.dispose());

describe('tiến độ và câu sai nhiều', () => {
  it('bảng học sinh × mã: lượt xong gần nhất, số lượt, bài đang dở; xếp theo tên gọi', async () => {
    await do60113('an', []);
    await h.call('POST', '/api/attempts', { cookie: student.binh?.cookie as string, body: { code: '60113' } });
    await do60113('ngoai', [0]);
    const p = (await get(`/api/classes/${classId}/progress`)).json;
    expect(p).toMatchObject({ unit: 1, units: [{ unit: 1 }] });
    expect(p.tasks).toHaveLength(47);
    expect(p.students.map((s: { name: string }) => s.name)).toEqual(['Nguyễn Văn An', 'Lê Bình']);
    const at = p.tasks.findIndex((t: { code: string }) => t.code === '60113');
    const total = (docOf('60113').body as { items: unknown[] }).items.length;
    expect(p.students[0].cells[at]).toEqual({ status: 'done', runs: 2, result: { kind: 'scored', first: total, total } });
    expect(p.students[1].cells[at]).toEqual({ status: 'started', runs: 0, result: null });
    expect(p.students[1].cells[0]).toEqual({ status: 'none', runs: 0, result: null });
  });

  it('câu sai nhiều lấy lượt hoàn thành đầu tiên; câu sai nhiều em hơn đứng trước; không tính người ngoài lớp', async () => {
    await do60113('binh', [1]);
    // Lượt sau làm sai câu khác: không tính.
    await do60113('binh', [2]);
    const m = (await get(`/api/classes/${classId}/mistakes?unit=1`)).json;
    expect(m.tasks.map((t: { code: string }) => t.code)).toEqual(['60113']);
    const lines = (docOf('60113').body as { fullLines: string[] }).fullLines;
    expect(m.tasks[0].items).toEqual([
      { n: 2, text: lines[1], students: 2, missed: 2 },
      { n: 1, text: lines[0], students: 2, missed: 1 },
    ]);
  });
});

describe('chi tiết học sinh', () => {
  it('các lượt mới nhất trước; mở một lượt thấy câu trả lời đầu và cuối; lượt của người khác 404', async () => {
    const an = student.an?.id as string;
    const w = (await get(`/api/classes/${classId}/students/${an}`)).json;
    expect(w.student).toEqual({ id: an, name: 'Nguyễn Văn An', username: 'an' });
    expect(w.attempts).toHaveLength(2);
    expect(w.attempts[0].startedAt).toBeGreaterThanOrEqual(w.attempts[1].startedAt);
    const first = w.attempts[1].id;
    const a = (await get(`/api/classes/${classId}/students/${an}/attempts/${first}`)).json;
    expect(a.items[0]).toMatchObject({ n: 1, label: 'second', tries: 2, inputMode: 'tap' });
    expect(a.items[0].answers).toHaveLength(2);
    expect(a.items[2].answers).toHaveLength(1);
    const binh = student.binh?.id as string;
    expect((await get(`/api/classes/${classId}/students/${binh}/attempts/${first}`)).status).toBe(404);
    expect((await get(`/api/classes/${classId}/students/${student.ngoai?.id}`)).status).toBe(404);
  });

  it('lớp khối khác không thấy kết quả Khối 6; khối chưa có bài thì Unit trống', async () => {
    const id = (await h.call('POST', '/api/classes', { cookie: teacher, body: { name: '9A', grade: 9 } })).json.id;
    const code = (await get(`/api/classes/${id}`)).json.joinCode;
    const an = student.an as { id: string; cookie: string };
    await h.call('POST', '/api/my/classes/join', { cookie: an.cookie, body: { code } });
    expect((await get(`/api/classes/${id}/progress`)).json).toMatchObject({ unit: null, units: [], tasks: [], students: [{ cells: [] }] });
    expect((await get(`/api/classes/${id}/mistakes`)).json.tasks).toEqual([]);
    const list = (await get(`/api/classes/${classId}/students/${an.id}`)).json.attempts;
    expect((await get(`/api/classes/${id}/students/${an.id}`)).json.attempts).toEqual([]);
    expect((await get(`/api/classes/${id}/students/${an.id}/attempts/${list[0].id}`)).status).toBe(404);
  });
});

describe('rút gọn kết quả', () => {
  it('bài mở chỉ còn nhãn cần chú ý nhất, kể cả Hỏi–đáp có đếm câu (B7)', () => {
    expect(summaryOf('open.write', { kind: 'open', firstCount: 3, total: 4 }, 'ready,kept,improved')).toEqual({ kind: 'open', label: 'kept' });
    expect(summaryOf('open.dialog', { kind: 'scored', firstCount: 3, total: 4 }, 'first,second')).toEqual({ kind: 'open', label: 'second' });
    expect(summaryOf('open.para', { kind: 'open' }, null)).toEqual({ kind: 'open', label: null });
    expect(summaryOf('repeat', { kind: 'scale', average: 83 }, null)).toEqual({ kind: 'scale', average: 83 });
    expect(summaryOf('repeat', { kind: 'scale' }, null)).toEqual({ kind: 'scale', average: null });
    expect(summaryOf('choose.noKey', { kind: 'saved' }, null)).toEqual({ kind: 'saved' });
    expect(summaryOf('choose.bank', null, null)).toBeNull();
  });

  it('câu trả lời: đủ mọi lần khi có ghi, không thì lần đầu và lần cuối', () => {
    expect(answersOf({ first: 'a', final: 'b', all: [{ text: 'a' }, { text: 'a' }, { text: 'b' }] })).toEqual({ answers: ['a', 'a', 'b'] });
    expect(answersOf({ first: ['x', 'y'], final: ['x', 'z'] })).toEqual({ answers: ['x / y', 'x / z'] });
    expect(answersOf({ first: 'a', final: 'a' })).toEqual({ answers: ['a'] });
    expect(answersOf({ choice: 'Reuse' })).toEqual({ answers: ['Reuse'] });
    expect(answersOf({ score: 71, all: [{ score: 71 }] })).toEqual({ answers: [], score: 71 });
    expect(answersOf(null)).toEqual({ answers: [] });
  });
});
