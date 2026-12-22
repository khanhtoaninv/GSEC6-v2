// Soạn bài: nháp không đụng bản đang chạy, xuất bản, cặp liên kết, ẩn và xóa, tên Unit và Lesson, 47 mã mở rồi lưu giống hệt.
import { newTask, setPath, type Library, type TaskDetail, type TaskDoc } from '@gsec/content/private';
import { count, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { publishTask } from '../src/domain/adminTasks';
import { taskDetail } from '../src/domain/drafts';
import { createHarness, docOf, docs, type Harness } from './helpers/api';

let h: Harness;
let admin = '';
let adminId = '';
let student = '';

beforeAll(async () => {
  h = await createHarness();
  adminId = await h.user('admin', 'quantri', 'quan-tri-vien-2026');
  await h.user('student', 'anh', 'hocsinh-an-1');
  admin = (await h.login('quantri', 'quan-tri-vien-2026')).cookie;
  student = (await h.login('anh', 'hocsinh-an-1')).cookie;
});
afterAll(async () => h.dispose());

const post = (path: string, body?: unknown, cookie = admin) => h.call('POST', path, { cookie, body });
const library = async () => (await h.call('GET', '/api/admin/tasks', { cookie: admin })).json as unknown as Library;
const rowOf = async (code: string) => (await library()).tasks.find((t) => t.code === code);
const idOf = async (code: string) => (await rowOf(code))?.id as string;
const detailOf = async (code: string) => (await h.call('GET', `/api/admin/tasks/${await idOf(code)}`, { cookie: admin })).json as unknown as TaskDetail;
const save = (d: TaskDetail, doc: TaskDoc, base = d.updatedAt) => post(`/api/admin/tasks/${d.id}/draft`, { base, doc });
const open = (code: string) => h.call('GET', `/api/tasks/${code}`, { cookie: student });

describe('quyền', () => {
  it('học sinh không gọi được route nào của phần soạn bài', async () => {
    const id = await idOf('60113');
    const paths: [string, string][] = [
      ['GET', `/api/admin/tasks/${id}`],
      ['POST', '/api/admin/tasks'],
      ['POST', `/api/admin/tasks/${id}/draft`],
      ['POST', `/api/admin/tasks/${id}/publish-with/${id}`],
      ['POST', `/api/admin/tasks/${id}/reviewed`],
      ['POST', `/api/admin/tasks/${id}/archive`],
      ['POST', `/api/admin/tasks/${id}/restore`],
      ['DELETE', `/api/admin/tasks/${id}`],
      ['POST', `/api/admin/tasks/${id}/code`],
      ['POST', `/api/admin/tasks/${id}/audio`],
      ['POST', '/api/admin/units'],
      ['POST', '/api/admin/lessons'],
      ['POST', '/api/admin/preview'],
      ['POST', '/api/admin/try-phrases'],
      ['POST', '/api/admin/corrections'],
    ];
    for (const [method, path] of paths) expect((await h.call(method, path, { cookie: student, ...(method === 'POST' ? { body: {} } : {}) })).status, path).toBe(403);
  });
});

describe('mở rồi lưu', () => {
  it('không sửa thì không tạo bản nháp, JSON giống hệt, đủ 47 mã', async () => {
    const lib = await library();
    expect(lib.tasks).toHaveLength(docs.length);
    for (const t of lib.tasks) {
      const d = (await h.call('GET', `/api/admin/tasks/${t.id}`, { cookie: admin })).json as unknown as TaskDetail;
      expect(d.doc, t.code).toEqual(docOf(t.code));
      expect((await save(d, d.doc)).status, t.code).toBe(200);
      const after = (await h.call('GET', `/api/admin/tasks/${t.id}`, { cookie: admin })).json as unknown as TaskDetail;
      expect(JSON.stringify(after), t.code).toBe(JSON.stringify(d));
    }
  });
});

describe('nháp và xuất bản', () => {
  it('sửa nháp không đổi bản học sinh đang nhận; tên chỉ đổi khi xuất bản', async () => {
    const d = await detailOf('60121');
    const doc = { ...d.doc, title: 'Tên mới', optional: true, intro: { ...d.doc.intro, body: 'Bản nháp' } } as TaskDoc;
    expect((await save(d, doc)).status).toBe(200);
    expect(await rowOf('60121')).toMatchObject({ title: docOf('60121').title, optional: false, status: 'published', draft: true, version: 2 });
    expect((await open('60121')).json.task).toMatchObject({ title: docOf('60121').title, intro: docOf('60121').intro });

    // Lưu lần nữa ghi vào chính bản nháp, không sinh phiên bản mới.
    const again = await detailOf('60121');
    expect(again).toMatchObject({ draft: true, liveVersion: 1 });
    await save(again, { ...again.doc, tag: 'Vocabulary 2' } as TaskDoc);
    expect((await rowOf('60121'))?.version).toBe(2);

    expect((await post(`/api/admin/tasks/${d.id}/publish`)).status).toBe(200);
    expect(await rowOf('60121')).toMatchObject({ title: 'Tên mới', optional: true, draft: false });
    expect((await open('60121')).json.task).toMatchObject({ title: 'Tên mới', intro: { body: 'Bản nháp' } });
  });

  it('bài đã đổi ở nơi khác: 409, không ghi đè', async () => {
    const d = await detailOf('60122');
    expect((await save(d, { ...d.doc, title: 'Người thứ nhất' } as TaskDoc)).status).toBe(200);
    expect((await save(d, { ...d.doc, title: 'Người thứ hai' } as TaskDoc)).status).toBe(409);
    expect((await detailOf('60122')).doc.title).toBe('Người thứ nhất');
  });

  it('lỗi cấu trúc, đổi mã, đổi dạng, liên kết lạ, tệp audio lạ: 400 kèm việc cần sửa', async () => {
    const d = await detailOf('60113');
    const bad: TaskDoc[] = [
      setPath(d.doc, 'body.items', []),
      { ...d.doc, code: '60199' },
      { ...newTask('choose.bank', '60113') },
      setPath(d.doc, 'link.saveFor', '99999'),
      setPath(d.doc, 'body.audio', { file: `${crypto.randomUUID()}.mp3`, segments: [{ label: '1', start: 0, end: 1, script: 'x' }] }),
      { ...d.doc, la: 1 } as unknown as TaskDoc,
    ];
    for (const doc of bad) {
      const r = await save(d, doc);
      expect(r.status).toBe(400);
      expect(r.json.issues.length).toBeGreaterThan(0);
    }
    expect((await post('/api/admin/tasks/khong-co/draft', { base: 1, doc: d.doc })).status).toBe(404);
    expect((await detailOf('60113')).draft).toBe(false);
  });
});

describe('tạo bài', () => {
  it('khung rỗng lưu nháp được, xuất bản bị chặn; trùng mã 409; Unit tự có', async () => {
    const r = await post('/api/admin/tasks', { doc: newTask('open.write', '99811') });
    expect(r.status).toBe(201);
    expect(await rowOf('99811')).toMatchObject({ status: 'draft', version: 1, draft: true });
    expect((await library()).units).toContainEqual({ grade: 9, unit: 98, name: null, aiNotes: null });
    expect((await open('99811')).status).toBe(404);
    const p = await post(`/api/admin/tasks/${r.json.id}/publish`);
    expect(p.status).toBe(409);
    expect(p.json.issues.join()).toMatch(/chỗ chưa nhập/);
    expect((await post('/api/admin/tasks', { doc: newTask('repeat', '99811') })).status).toBe(409);
    expect((await post('/api/admin/tasks', { doc: { code: '99812' } })).status).toBe(400);
    expect((await post('/api/admin/tasks', { doc: { ...docOf('60113'), code: '50111' } })).status).toBe(400);
  });

  it('bài chưa từng xuất bản: tên ở Kho Task theo luôn bản nháp', async () => {
    const d = await detailOf('99811');
    await save(d, { ...d.doc, title: 'Bài mới' });
    expect(await rowOf('99811')).toMatchObject({ title: 'Bài mới', version: 1 });
  });
});

describe('cặp liên kết (Spec 13.1a)', () => {
  const change = async (code: string, title: string) => {
    const d = await detailOf(code);
    await save(d, { ...d.doc, title } as TaskDoc);
  };

  it('xuất bản bản mới của mã nguồn: mã nhận cần rà lại tới khi bấm "Đã rà lại"', async () => {
    await change('60135', 'Nguồn 2');
    await post(`/api/admin/tasks/${await idOf('60135')}/publish`);
    expect((await rowOf('60136'))?.needsReview).toBe(true);
    expect((await detailOf('60135')).partners).toMatchObject([{ role: 'target', code: '60136', needsReview: true, linksBack: true }]);
    expect((await post(`/api/admin/tasks/${await idOf('60136')}/reviewed`)).status).toBe(200);
    expect((await rowOf('60136'))?.needsReview).toBe(false);
    // Xuất bản lại mà không có bản mới thì không đánh dấu.
    await post(`/api/admin/tasks/${await idOf('60135')}/publish`);
    expect((await rowOf('60136'))?.needsReview).toBe(false);
  });

  it('mã nhận không xuất bản trước mã nguồn; xuất bản cả cặp thì được, một mã lỗi thì không mã nào', async () => {
    const [from, to] = [await idOf('60154'), await idOf('60155')];
    await post(`/api/admin/tasks/${from}/unpublish`);
    await post(`/api/admin/tasks/${to}/unpublish`);
    const alone = await post(`/api/admin/tasks/${to}/publish`);
    expect(alone.json.issues).toEqual(['Mã nguồn 60154 chưa xuất bản.']);

    const d = await detailOf('60155');
    await save(d, setPath(d.doc, 'body.prompt', '…'));
    const broken = await post(`/api/admin/tasks/${to}/publish-with/${from}`);
    expect(broken.status).toBe(409);
    expect(broken.json.issues[0]).toMatch(/^60155: /);
    expect((await rowOf('60154'))?.status).toBe('draft');

    const d2 = await detailOf('60155');
    await save(d2, d.doc);
    expect((await post(`/api/admin/tasks/${to}/publish-with/${from}`)).status).toBe(200);
    expect([(await rowOf('60154'))?.status, (await rowOf('60155'))?.status, (await rowOf('60155'))?.needsReview]).toEqual(['published', 'published', false]);
    expect((await post(`/api/admin/tasks/${to}/publish-with/${await idOf('60113')}`)).status).toBe(404);
  });

  it('6 mã còn lời sửa AI nháp: staging chặn, duyệt hết thì xuất bản được', async () => {
    const drafts = docs.filter((d) => JSON.stringify(d).includes('"ai_draft"')).map((d) => d.code);
    expect(drafts).toHaveLength(6);
    const id = await idOf('60175');
    expect(await publishTask(h.db, id, 'staging', adminId)).toMatchObject({ ok: false, error: 'blocked' });
    const d = (await taskDetail(h.db, id, 'staging')) as TaskDetail;
    await save(d, JSON.parse(JSON.stringify(d.doc).replaceAll('"ai_draft"', '"approved"')) as TaskDoc);
    expect(await publishTask(h.db, id, 'staging', adminId)).toEqual({ ok: true });
  });
});

describe('ẩn, khôi phục, xóa (Spec 13.3)', () => {
  it('đã có lượt làm của học sinh thì chỉ ẩn được; ẩn thì học sinh không mở được, khôi phục về nháp', async () => {
    const id = await idOf('60114');
    await post('/api/attempts', { code: '60114' }, student);
    const r = await h.call('DELETE', `/api/admin/tasks/${id}`, { cookie: admin });
    expect(r.status).toBe(409);
    expect(r.json.issues.join()).toMatch(/lượt làm/);
    expect((await post(`/api/admin/tasks/${id}/archive`)).status).toBe(200);
    expect((await open('60114')).status).toBe(404);
    expect((await post(`/api/admin/tasks/${id}/publish`)).status).toBe(409);
    expect((await post(`/api/admin/tasks/${id}/restore`)).status).toBe(200);
    expect(await rowOf('60114')).toMatchObject({ archived: false, status: 'draft' });
    await post(`/api/admin/tasks/${id}/publish`);
    expect((await open('60114')).status).toBe(200);
  });

  it('bài đang được bài khác liên kết thì không xóa được', async () => {
    const r = await h.call('DELETE', `/api/admin/tasks/${await idOf('60185')}`, { cookie: admin });
    expect(r.json.issues.join()).toMatch(/60184/);
  });

  it('chưa học sinh nào làm thì xóa hẳn được, kể cả khi Admin đã làm thử', async () => {
    const made = await post('/api/admin/tasks', { doc: { ...docOf('60186'), code: '99821' } });
    const id = made.json.id as string;
    await post(`/api/admin/tasks/${id}/publish`);
    expect((await post('/api/attempts', { code: '99821' })).status).toBe(200);
    expect((await h.call('DELETE', `/api/admin/tasks/${id}`, { cookie: admin })).status).toBe(200);
    expect(await rowOf('99821')).toBeUndefined();
    const left = await h.db.select({ n: count() }).from(schema.taskVersion).where(eq(schema.taskVersion.taskId, id));
    expect(left[0]?.n).toBe(0);
    expect((await h.call('DELETE', `/api/admin/tasks/${id}`, { cookie: admin })).status).toBe(404);
  });
});

describe('Task ID, Unit, Lesson', () => {
  it('đổi Task ID: trùng 409, sai 400, đổi được thì liên kết đi theo', async () => {
    const id = await idOf('60165');
    expect((await post(`/api/admin/tasks/${id}/code`, { code: '60111' })).status).toBe(409);
    expect((await post(`/api/admin/tasks/${id}/code`, { code: '50111' })).status).toBe(400);
    expect((await post('/api/admin/tasks/khong-co/code', { code: '60199' })).status).toBe(404);
    expect((await post(`/api/admin/tasks/${id}/code`, { code: '60167' })).status).toBe(200);
    expect((await detailOf('60166')).doc.link?.from).toBe('60167');
    expect((await post(`/api/admin/tasks/${id}/code`, { code: '60165' })).status).toBe(200);
  });

  it('tên và ghi chú Unit, tên Lesson: sửa, để trống là bỏ; chỗ không có bài 404', async () => {
    expect((await post('/api/admin/units', { grade: 6, unit: 1, name: ' My School ', aiNotes: 'school things' })).status).toBe(200);
    expect((await post('/api/admin/lessons', { grade: 6, unit: 1, lesson: 2, title: 'A closer look 1' })).status).toBe(200);
    const lib = await library();
    expect(lib.units).toContainEqual({ grade: 6, unit: 1, name: 'My School', aiNotes: 'school things' });
    expect(lib.lessons).toEqual([{ grade: 6, unit: 1, lesson: 2, title: 'A closer look 1' }]);
    await post('/api/admin/lessons', { grade: 6, unit: 1, lesson: 2, title: '' });
    expect((await library()).lessons).toEqual([]);
    expect((await post('/api/admin/units', { grade: 8, unit: 1, name: 'x', aiNotes: '' })).status).toBe(404);
    expect((await post('/api/admin/lessons', { grade: 8, unit: 1, lesson: 1, title: 'x' })).status).toBe(404);
  });
});
