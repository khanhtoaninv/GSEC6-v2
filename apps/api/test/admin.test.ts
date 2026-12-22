import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { listAdminTasks, publishTask } from '../src/domain/adminTasks';
import { createHarness, type Harness } from './helpers/api';

let h: Harness;
let admin = '';
let adminId = '';
let student = '';

beforeAll(async () => {
  h = await createHarness();
  adminId = await h.user('admin', 'quantri', 'quan-tri-vien-2026');
  await h.user('student', 'an', 'hocsinh-an-1');
  admin = (await h.login('quantri', 'quan-tri-vien-2026')).cookie;
  student = (await h.login('an', 'hocsinh-an-1')).cookie;
});
afterAll(async () => h.dispose());

const audits = async (action: string) =>
  (await h.d1.prepare('SELECT count(*) AS n FROM audit_log WHERE action = ?').bind(action).first<{ n: number }>())?.n;

describe('tài khoản', () => {
  let id = '';

  it('học sinh gọi API Admin: 403', async () => {
    expect((await h.call('GET', '/api/admin/accounts', { cookie: student })).status).toBe(403);
    expect((await h.call('GET', '/api/admin/tasks', { cookie: student })).status).toBe(403);
  });

  it('tạo học sinh với mật khẩu tạm; trùng tên 409; mật khẩu tạm yếu 400', async () => {
    const r = await h.call('POST', '/api/admin/accounts', {
      cookie: admin,
      body: { role: 'student', username: 'Chi', fullName: 'Trần Chi', tempPassword: 'tam-thoi-1' },
    });
    expect(r.status).toBe(201);
    id = r.json.id;
    const dup = await h.call('POST', '/api/admin/accounts', { cookie: admin, body: { role: 'student', username: 'chi', tempPassword: 'tam-thoi-2' } });
    expect(dup.status).toBe(409);
    const weak = await h.call('POST', '/api/admin/accounts', { cookie: admin, body: { role: 'teacher', username: 'gv1', tempPassword: 'ngan-qua' } });
    expect(weak.json.error).toBe('weak_password');
    const bad = await h.call('POST', '/api/admin/accounts', { cookie: admin, body: { role: 'student', username: 'có dấu', tempPassword: 'tam-thoi-1' } });
    expect(bad.status).toBe(400);
    const list = await h.call('GET', '/api/admin/accounts', { cookie: admin });
    const chi = list.json.accounts.find((a: { username: string }) => a.username === 'chi');
    expect(chi).toMatchObject({ role: 'student', fullName: 'Trần Chi', mustChangePassword: true, status: 'active', totpEnabled: false });
    expect(list.text).not.toContain('pbkdf2');
    expect(await audits('account.create')).toBeGreaterThanOrEqual(1);
  });

  it('đặt lại mật khẩu tạm: đăng xuất mọi phiên, lần sau phải đổi', async () => {
    const before = (await h.login('chi', 'tam-thoi-1')).cookie;
    const r = await h.call('POST', `/api/admin/accounts/${id}/reset-password`, { cookie: admin, body: { tempPassword: 'tam-thoi-moi' } });
    expect(r.status).toBe(200);
    expect((await h.call('GET', '/api/me', { cookie: before })).status).toBe(401);
    expect((await h.login('chi', 'tam-thoi-moi')).json.mustChangePassword).toBe(true);
    expect((await h.call('POST', '/api/admin/accounts/khong-co/reset-password', { cookie: admin, body: { tempPassword: 'tam-thoi-moi' } })).status).toBe(404);
  });

  it('khóa tài khoản: phiên mất, không đăng nhập được; mở lại thì vào được; không tự khóa mình', async () => {
    const s = (await h.login('chi', 'tam-thoi-moi')).cookie;
    expect((await h.call('POST', `/api/admin/accounts/${id}/status`, { cookie: admin, body: { status: 'disabled' } })).status).toBe(200);
    expect((await h.call('GET', '/api/me', { cookie: s })).status).toBe(401);
    expect((await h.login('chi', 'tam-thoi-moi')).status).toBe(401);
    expect((await h.call('POST', `/api/admin/accounts/${id}/status`, { cookie: admin, body: { status: 'active' } })).status).toBe(200);
    expect((await h.login('chi', 'tam-thoi-moi')).status).toBe(200);
    expect((await h.call('POST', `/api/admin/accounts/${adminId}/status`, { cookie: admin, body: { status: 'disabled' } })).status).toBe(400);
    expect((await h.call('POST', '/api/admin/accounts/khong-co/status', { cookie: admin, body: { status: 'disabled' } })).status).toBe(404);
    expect(await audits('account.disable')).toBe(1);
    expect(await audits('account.enable')).toBe(1);
  });
});

describe('hồ sơ', () => {
  const rowOf = async (username: string, env = {}) =>
    ((await h.call('GET', '/api/admin/accounts', { cookie: admin, env })).json.accounts as Record<string, unknown>[]).find((a) => a.username === username);

  it('SĐT phụ huynh mã hóa khi lưu, danh sách chỉ trả 3 số cuối; đồng ý có thời điểm; rút đồng ý thì xóa', async () => {
    const env = { DATA_KEY: btoa('k'.repeat(32)) };
    const make = (parentPhone: string) =>
      h.call('POST', '/api/admin/accounts', { cookie: admin, env, body: { role: 'student', username: 'dung', fullName: 'Lê Dung', tempPassword: 'tam-thoi-1', parentPhone, zaloConsent: true } });
    expect((await make('12345')).status).toBe(400);
    const id = (await make('+84 912 345 678')).json.id as string;
    const stored = await h.db.query.studentProfile.findFirst({ where: eq(schema.studentProfile.userId, id) });
    expect(stored?.parentPhone).toMatch(/^enc:v1:/);
    const row = await rowOf('dung', env);
    expect(row).toMatchObject({ phoneEnd: '678', recordingConsentAt: null });
    expect(row?.zaloConsentAt).toBeGreaterThan(0);
    expect(JSON.stringify(row)).not.toContain('912');

    const save = (body: object) => h.call('POST', `/api/admin/accounts/${id}/profile`, { cookie: admin, env, body });
    expect((await save({ fullName: 'Lê Thị Dung', zaloConsent: true, recordingConsent: true })).status).toBe(200);
    const kept = await rowOf('dung', env);
    // Giữ số cũ và thời điểm đồng ý cũ khi không đổi.
    expect(kept).toMatchObject({ fullName: 'Lê Thị Dung', phoneEnd: '678', zaloConsentAt: row?.zaloConsentAt });
    expect(kept?.recordingConsentAt).toBeGreaterThan(0);
    await save({ fullName: 'Lê Thị Dung', parentPhone: null });
    expect(await rowOf('dung', env)).toMatchObject({ phoneEnd: null, zaloConsentAt: null, recordingConsentAt: null });
    const log = await h.d1.prepare("SELECT group_concat(detail) AS d FROM audit_log WHERE action = 'account.profile'").first<{ d: string }>();
    expect(log?.d).not.toMatch(/Dung|0912/);
  });

  it('tên hiện của giáo viên; tài khoản lạ 404; học sinh không sửa được', async () => {
    const id = (await h.call('POST', '/api/admin/accounts', { cookie: admin, body: { role: 'teacher', username: 'co-mai', fullName: 'Cô Mai', tempPassword: 'giao-vien-mai-1' } })).json.id as string;
    expect(await rowOf('co-mai')).toMatchObject({ fullName: 'Cô Mai', phoneEnd: null });
    await h.call('POST', `/api/admin/accounts/${id}/profile`, { cookie: admin, body: { fullName: 'Cô Tuyết Mai' } });
    expect((await h.login('co-mai', 'giao-vien-mai-1')).json.displayName).toBe('Cô Tuyết Mai');
    expect((await h.call('POST', '/api/admin/accounts/khong-co/profile', { cookie: admin, body: { fullName: 'x' } })).status).toBe(404);
    expect((await h.call('POST', `/api/admin/accounts/${id}/profile`, { cookie: student, body: { fullName: 'x' } })).status).toBe(403);
  });
});

describe('xuất bản bài', () => {
  const taskOf = async (code: string) =>
    ((await h.call('GET', '/api/admin/tasks', { cookie: admin })).json.tasks as { id: string; code: string; status: string; issues: unknown[] }[]).find(
      (t) => t.code === code,
    );

  it('danh sách theo Task ID kèm trạng thái và lỗi kiểm', async () => {
    const r = await h.call('GET', '/api/admin/tasks', { cookie: admin });
    const codes = r.json.tasks.map((t: { code: string }) => t.code);
    expect(codes).toEqual([...codes].sort());
    expect((await taskOf('60113'))?.status).toBe('published');
  });

  it('gỡ xuất bản thì học sinh không mở được; xuất bản lại thì mở được (có audit)', async () => {
    const t = await taskOf('60113');
    expect((await h.call('POST', `/api/admin/tasks/${t?.id}/unpublish`, { cookie: admin })).status).toBe(200);
    expect((await h.call('GET', '/api/tasks/60113', { cookie: student })).status).toBe(404);
    expect((await h.call('POST', `/api/admin/tasks/${t?.id}/publish`, { cookie: admin })).status).toBe(200);
    expect((await h.call('GET', '/api/tasks/60113', { cookie: student })).json.status).toBe('ready');
    expect(await audits('task.publish')).toBe(1);
    expect(await audits('task.unpublish')).toBe(1);
  });

  it('lời sửa còn là AI nháp: dev xuất bản được, staging chặn (Q3 của GĐ3)', async () => {
    const t = await taskOf('60115');
    expect(t).toMatchObject({ status: 'published', issues: [] });
    expect(await publishTask(h.db, t?.id as string, 'dev', adminId)).toEqual({ ok: true });
    expect(await publishTask(h.db, t?.id as string, 'staging', adminId)).toMatchObject({ ok: false, error: 'blocked' });
  });

  it('bài còn lỗi kiểm thì không xuất bản được (409 kèm lỗi); bài nháp có giả định bị chặn ở production', async () => {
    // Bản mới của 60116 còn chỗ chưa nhập: dev cũng không xuất bản được.
    const talk = await h.db.query.task.findFirst({ where: eq(schema.task.code, '60116') });
    const v1 = await h.db.query.taskVersion.findFirst({ where: eq(schema.taskVersion.taskId, talk?.id as string) });
    const content = structuredClone(v1?.content) as { body: { prompt: string } };
    content.body.prompt = '…';
    await h.db.insert(schema.taskVersion).values({ id: crypto.randomUUID(), taskId: talk?.id as string, version: 2, content, provisional: true, createdAt: 1 });
    const r = await h.call('POST', `/api/admin/tasks/${talk?.id}/publish`, { cookie: admin });
    expect(r.status).toBe(409);
    expect(r.json.issues.length).toBeGreaterThan(0);
    const t = await taskOf('60113');
    const prod = await publishTask(h.db, t?.id as string, 'production', adminId);
    expect(prod).toMatchObject({ ok: false, error: 'blocked' });
    const prodList = await listAdminTasks(h.db, 'production');
    expect(prodList.find((x) => x.code === '60113')?.provisional).toBe(true);
    expect(prodList.find((x) => x.code === '60113')?.issues.length).toBeGreaterThan(0);
    expect((await h.call('POST', '/api/admin/tasks/khong-co/publish', { cookie: admin })).status).toBe(404);
    expect((await h.call('POST', '/api/admin/tasks/khong-co/unpublish', { cookie: admin })).status).toBe(404);
  });
});
