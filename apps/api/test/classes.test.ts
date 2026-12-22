// Lớp học: quyền theo lớp, lời mời, mã lớp, vào và rời lớp (Spec 10.4a; T6, T11, T15).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createHarness, type Harness } from './helpers/api';

let h: Harness;
const jar: Record<string, string> = {};
const ids: Record<string, string> = {};

beforeAll(async () => {
  h = await createHarness();
  for (const [name, role, pw] of [
    ['quantri', 'admin', 'quan-tri-vien-2026'],
    ['co-lan', 'teacher', 'giao-vien-lan-1'],
    ['thay-huy', 'teacher', 'giao-vien-huy-1'],
    ['anh', 'student', 'hocsinh-anh-1'],
    ['binh', 'student', 'hocsinh-binh-1'],
  ] as const) {
    ids[name] = await h.user(role, name, pw, { fullName: `Tên ${name}` });
    jar[name] = (await h.login(name, pw)).cookie;
  }
});
afterAll(async () => h.dispose());
beforeEach(() => h.resetLimiter());

const get = (who: string, path: string) => h.call('GET', path, { cookie: jar[who] as string });
const post = (who: string, path: string, body?: unknown) => h.call('POST', path, { cookie: jar[who] as string, ...(body === undefined ? {} : { body }) });
const audits = async (action: string) => (await h.d1.prepare('SELECT count(*) AS n FROM audit_log WHERE action = ?').bind(action).first<{ n: number }>())?.n;

async function newClass(who = 'co-lan', grade = 6) {
  const id = (await post(who, '/api/classes', { name: '6A', grade })).json.id as string;
  return { id, code: (await get(who, `/api/classes/${id}`)).json.joinCode as string };
}

describe('lớp của giáo viên', () => {
  it('tạo lớp có mã 6 ký tự; học sinh gọi thì 403; giáo viên khác và mã lạ đều 404', async () => {
    const k = await newClass();
    expect(k.code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/);
    expect((await get('anh', '/api/classes')).status).toBe(403);
    expect((await get('co-lan', '/api/classes/khong-co')).status).toBe(404);
    const paths = ['', '/progress', '/mistakes', `/students/${ids.anh}`, `/students/${ids.anh}/attempts/x`];
    for (const p of paths) expect((await get('thay-huy', `/api/classes/${k.id}${p}`)).status, p).toBe(404);
    for (const [p, body] of [['/grade', { grade: 7 }], ['/invites', { username: 'anh' }], ['/invites/x/cancel', undefined], [`/students/${ids.anh}/remove`, undefined]] as const) {
      expect((await post('thay-huy', `/api/classes/${k.id}${p}`, body)).status, p).toBe(404);
    }
    const mine = (await get('thay-huy', '/api/classes')).json.classes as { id: string }[];
    expect(mine.some((x) => x.id === k.id)).toBe(false);
  });

  it('Admin thấy mọi lớp, tạo lớp phải nêu giáo viên; giáo viên không tạo hộ người khác được', async () => {
    expect((await post('quantri', '/api/classes', { name: '7B', grade: 7 })).status).toBe(400);
    expect((await post('quantri', '/api/classes', { name: '7B', grade: 7, teacherId: ids.anh })).status).toBe(400);
    const id = (await post('quantri', '/api/classes', { name: '7B', grade: 7, teacherId: ids['thay-huy'] })).json.id;
    expect((await get('thay-huy', `/api/classes/${id}`)).json).toMatchObject({ name: '7B', grade: 7, teacher: 'Tên thay-huy', students: 0, pending: 0 });
    expect((await get('quantri', '/api/classes')).json.classes.map((k: { id: string }) => k.id)).toContain(id);
    const own = (await post('co-lan', '/api/classes', { name: '8C', grade: 8, teacherId: ids['thay-huy'] })).json.id;
    expect((await get('co-lan', `/api/classes/${own}`)).status).toBe(200);
    expect((await get('thay-huy', `/api/classes/${own}`)).status).toBe(404);
  });

  it('khối ngoài 6–9 bị từ chối; đổi khối có nhật ký', async () => {
    const k = await newClass();
    expect((await post('co-lan', '/api/classes', { name: 'x', grade: 5 })).status).toBe(400);
    expect((await post('co-lan', `/api/classes/${k.id}/grade`, { grade: 9 })).status).toBe(200);
    expect((await get('co-lan', `/api/classes/${k.id}`)).json.grade).toBe(9);
    expect(await audits('class.grade')).toBe(1);
  });
});

describe('lời mời', () => {
  it('chỉ khi học sinh chấp nhận mới vào lớp; từ chối thì không vào; hủy thì học sinh không thấy nữa', async () => {
    const k = await newClass();
    expect((await post('co-lan', `/api/classes/${k.id}/invites`, { username: 'Anh' })).status).toBe(200);
    // Mời lại khi đang chờ: không tạo thêm.
    await post('co-lan', `/api/classes/${k.id}/invites`, { username: 'anh' });
    const detail = (await get('co-lan', `/api/classes/${k.id}`)).json;
    expect(detail.members).toEqual([]);
    expect(detail.invites.map((i: { username: string }) => i.username)).toEqual(['anh']);
    const seen = (await get('anh', '/api/my/classes')).json.invites;
    expect(seen[0]).toMatchObject({ name: '6A', grade: 6, teacher: 'Tên co-lan', students: 0 });
    expect(JSON.stringify(seen)).not.toContain(k.code);
    expect((await post('anh', '/api/my/classes/preview', { code: k.code })).json.inviteId).toBe(seen[0].id);
    expect((await post('binh', `/api/my/invites/${seen[0].id}/accept`)).status).toBe(404);

    expect((await post('anh', `/api/my/invites/${seen[0].id}/decline`)).status).toBe(200);
    expect((await get('co-lan', `/api/classes/${k.id}`)).json).toMatchObject({ members: [], invites: [] });
    expect((await post('anh', `/api/my/invites/${seen[0].id}/accept`)).status).toBe(404);

    await post('co-lan', `/api/classes/${k.id}/invites`, { username: 'anh' });
    const again = (await get('anh', '/api/my/classes')).json.invites[0].id;
    expect((await post('anh', `/api/my/invites/${again}/accept`)).status).toBe(200);
    const after = (await get('co-lan', `/api/classes/${k.id}`)).json;
    expect(after).toMatchObject({ students: 1, pending: 0, members: [{ name: 'Tên anh', username: 'anh' }] });
    expect((await post('co-lan', `/api/classes/${k.id}/invites`, { username: 'anh' })).status).toBe(409);

    await post('co-lan', `/api/classes/${k.id}/invites`, { username: 'binh' });
    const inv = (await get('co-lan', `/api/classes/${k.id}`)).json.invites[0].id;
    expect((await post('co-lan', `/api/classes/${k.id}/invites/${inv}/cancel`)).status).toBe(200);
    expect((await post('co-lan', `/api/classes/${k.id}/invites/${inv}/cancel`)).status).toBe(404);
    expect((await get('binh', '/api/my/classes')).json.invites).toEqual([]);
  });

  it('tên không có và tên của giáo viên trả lời y như tên học sinh thật: không dò được tài khoản (T11)', async () => {
    const k = await newClass();
    const real = await post('co-lan', `/api/classes/${k.id}/invites`, { username: 'binh' });
    for (const username of ['khong-ai-ca', 'thay-huy']) {
      const r = await post('co-lan', `/api/classes/${k.id}/invites`, { username });
      expect([r.status, r.json]).toEqual([real.status, real.json]);
    }
    expect((await get('co-lan', `/api/classes/${k.id}`)).json.invites).toHaveLength(3);
  });

  it('tối đa 30 lời mời mỗi giờ', async () => {
    const k = await newClass();
    for (let i = 0; i < 30; i++) expect((await post('co-lan', `/api/classes/${k.id}/invites`, { username: `ten-${i}` })).status).toBe(200);
    const r = await post('co-lan', `/api/classes/${k.id}/invites`, { username: 'ten-31' });
    expect(r.status).toBe(429);
    expect(r.json.retryAfterMs).toBeGreaterThan(0);
  });
});

describe('mã lớp', () => {
  it('xem trước rồi chấp nhận; gõ thường và có khoảng trắng vẫn nhận; rời lớp rồi vào lại được', async () => {
    const k = await newClass('thay-huy');
    const typed = ` ${k.code.slice(0, 3).toLowerCase()} ${k.code.slice(3)} `;
    const p = await post('anh', '/api/my/classes/preview', { code: typed });
    expect(p.json).toEqual({ name: '6A', grade: 6, teacher: 'Tên thay-huy', students: 0, joined: false, inviteId: null });
    expect((await get('anh', '/api/my/classes')).json.classes.some((x: { id: string }) => x.id === k.id)).toBe(false);
    expect((await post('anh', '/api/my/classes/join', { code: k.code })).status).toBe(200);
    expect((await post('anh', '/api/my/classes/join', { code: k.code })).status).toBe(409);
    expect((await post('anh', '/api/my/classes/preview', { code: k.code })).json.joined).toBe(true);
    expect((await get('thay-huy', `/api/classes/${k.id}/students/${ids.anh}`)).status).toBe(200);

    expect((await post('anh', `/api/my/classes/${k.id}/leave`)).status).toBe(200);
    expect((await post('anh', `/api/my/classes/${k.id}/leave`)).status).toBe(404);
    // Rời lớp là giáo viên mất quyền xem ngay.
    expect((await get('thay-huy', `/api/classes/${k.id}/students/${ids.anh}`)).status).toBe(404);
    expect((await get('thay-huy', `/api/classes/${k.id}/progress`)).json.students).toEqual([]);

    expect((await post('anh', '/api/my/classes/join', { code: k.code })).status).toBe(200);
    expect((await post('thay-huy', `/api/classes/${k.id}/students/${ids.anh}/remove`)).status).toBe(200);
    expect((await post('thay-huy', `/api/classes/${k.id}/students/${ids.anh}/remove`)).status).toBe(404);
    expect(await audits('class.remove')).toBe(1);
  });

  it('sai 5 lần thì khóa 15 phút, mã đúng cũng không vào được; lời mời vẫn nhận được', async () => {
    let now = Date.now();
    h.resetLimiter(() => now);
    const k = await newClass();
    // Chuỗi không đúng dạng mã lớp không tính là một lần đoán.
    expect((await post('binh', '/api/my/classes/preview', { code: 'ABC0O1' })).status).toBe(400);
    const wrong = k.code === 'AAAAAA' ? 'BBBBBB' : 'AAAAAA';
    for (const left of [4, 3, 2, 1]) {
      const r = await post('binh', '/api/my/classes/preview', { code: wrong });
      expect([r.status, r.json.remaining]).toEqual([404, left]);
    }
    expect((await post('binh', '/api/my/classes/join', { code: wrong })).status).toBe(429);
    expect((await post('binh', '/api/my/classes/join', { code: k.code })).status).toBe(429);
    expect(await audits('class.codeFailed')).toBe(5);
    await post('co-lan', `/api/classes/${k.id}/invites`, { username: 'binh' });
    const inv = (await get('binh', '/api/my/classes')).json.invites.find((i: { name: string }) => i.name === '6A').id;
    expect((await post('binh', `/api/my/invites/${inv}/accept`)).status).toBe(200);
    now += 15 * 60_000 + 1;
    expect((await post('binh', '/api/my/classes/preview', { code: k.code })).json.joined).toBe(true);
  });

  it('giáo viên và Admin không vào lớp như học sinh được', async () => {
    expect((await get('co-lan', '/api/my/classes')).status).toBe(403);
    expect((await get('quantri', '/api/my/classes')).status).toBe(403);
  });
});

describe('khối của học sinh theo lớp (Spec 3.2a)', () => {
  it('vào lớp Khối 9 thì danh sách mã là của Khối 9, mã Khối 6 vẫn mở được; rời lớp thì về như cũ', async () => {
    const cookie = await (async () => {
      await h.user('student', 'chi', 'hocsinh-chi-1');
      return (await h.login('chi', 'hocsinh-chi-1')).cookie;
    })();
    jar.chi = cookie;
    expect((await get('chi', '/api/tasks')).json.grade).toBe(6);
    const k = await newClass('co-lan', 9);
    await post('chi', '/api/my/classes/join', { code: k.code });
    expect((await get('chi', '/api/tasks')).json).toMatchObject({ grade: 9, unit: 1, tasks: [] });
    expect((await get('chi', '/api/tasks/60113')).status).toBe(200);
    await post('chi', `/api/my/classes/${k.id}/leave`);
    expect((await get('chi', '/api/tasks')).json).toMatchObject({ grade: 6, unit: 1 });
  });
});
