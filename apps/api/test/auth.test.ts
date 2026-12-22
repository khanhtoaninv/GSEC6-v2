import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { stepAt, totpCode } from '../src/security/totp';
import { createHarness, type Harness } from './helpers/api';

let h: Harness;
const DATA_KEY = Buffer.alloc(32, 7).toString('base64');
const staging = { ENVIRONMENT: 'staging' as const, DATA_KEY };

beforeAll(async () => {
  h = await createHarness();
  await h.user('student', 'an', 'hocsinh-an-1');
  await h.user('student', 'binh', 'tam-thoi-123', { changed: false });
  await h.user('admin', 'quantri', 'quan-tri-vien-2026');
});
afterAll(async () => h.dispose());

describe('đăng nhập', () => {
  it('đúng tên và mật khẩu: 200, cookie HttpOnly SameSite=Lax, trả Me không lộ băm', async () => {
    const r = await h.login('An', 'hocsinh-an-1');
    expect(r.status).toBe(200);
    expect(r.headers.get('Set-Cookie')).toMatch(/^gsec_session=.+HttpOnly.*SameSite=Lax/);
    expect(r.json).toMatchObject({ username: 'an', role: 'student', mustChangePassword: false, totpRequired: false });
    expect(r.text).not.toContain('pbkdf2');
    const me = await h.call('GET', '/api/me', { cookie: r.cookie });
    expect(me.json.username).toBe('an');
  });

  it('sai mật khẩu hoặc tên không có: cùng mã lỗi 401', async () => {
    expect((await h.login('an', 'sai-mat-khau')).json.error).toBe('invalid_login');
    expect((await h.login('khong-co', 'sai-mat-khau')).json.error).toBe('invalid_login');
  });

  it('chưa đăng nhập hoặc cookie lạ: 401', async () => {
    expect((await h.call('GET', '/api/me')).status).toBe(401);
    expect((await h.call('GET', '/api/me', { cookie: 'gsec_session=gia-mao' })).status).toBe(401);
  });

  it('sai 5 lần thì khóa tên đăng nhập, kể cả khi lần sau đúng mật khẩu (429)', async () => {
    h.resetLimiter();
    for (let i = 0; i < 5; i++) expect((await h.login('an', 'sai-mat-khau')).status).toBe(401);
    const locked = await h.login('an', 'hocsinh-an-1');
    expect(locked.status).toBe(429);
    expect(locked.json.retryAfterMs).toBeGreaterThan(0);
    h.resetLimiter();
    expect((await h.login('an', 'hocsinh-an-1')).status).toBe(200);
  });

  it('gửi 12 mật khẩu sai cùng lúc: chỉ 5 lần được kiểm, còn lại 429', async () => {
    h.resetLimiter();
    const rs = await Promise.all(Array.from({ length: 12 }, () => h.login('an', 'sai-mat-khau')));
    expect(rs.filter((r) => r.status === 401)).toHaveLength(5);
    expect(rs.filter((r) => r.status === 429)).toHaveLength(7);
    h.resetLimiter();
  });

  it('đăng nhập đúng thì xóa số lần sai trước đó của tên này', async () => {
    h.resetLimiter();
    for (let i = 0; i < 4; i++) await h.login('an', 'sai-mat-khau');
    expect((await h.login('an', 'hocsinh-an-1')).status).toBe(200);
    for (let i = 0; i < 4; i++) expect((await h.login('an', 'sai-mat-khau')).status).toBe(401);
    expect((await h.login('an', 'hocsinh-an-1')).status).toBe(200);
    h.resetLimiter();
  });

  it('đăng xuất xóa phiên', async () => {
    const { cookie } = await h.login('an', 'hocsinh-an-1');
    expect((await h.call('POST', '/api/auth/logout', { cookie })).status).toBe(200);
    expect((await h.call('GET', '/api/me', { cookie })).status).toBe(401);
  });
});

describe('mật khẩu tạm', () => {
  it('phải đổi trước khi làm bài; mật khẩu mới yếu hoặc trùng thì 400', async () => {
    const { cookie, json } = await h.login('binh', 'tam-thoi-123');
    expect(json.mustChangePassword).toBe(true);
    expect((await h.call('GET', '/api/tasks', { cookie })).json.error).toBe('must_change_password');
    const weak = await h.call('POST', '/api/auth/password', { cookie, body: { current: 'tam-thoi-123', next: 'ngan' } });
    expect(weak.json).toMatchObject({ error: 'weak_password', problems: ['tooShort'] });
    const same = await h.call('POST', '/api/auth/password', { cookie, body: { current: 'tam-thoi-123', next: 'tam-thoi-123' } });
    expect(same.json.problems).toEqual(['same']);
    const wrong = await h.call('POST', '/api/auth/password', { cookie, body: { current: 'khong-dung', next: 'mat-khau-moi-1' } });
    expect(wrong.status).toBe(401);
  });

  it('đổi xong thì làm bài được, các phiên khác bị đăng xuất', async () => {
    const other = await h.login('binh', 'tam-thoi-123');
    const { cookie } = await h.login('binh', 'tam-thoi-123');
    const r = await h.call('POST', '/api/auth/password', { cookie, body: { current: 'tam-thoi-123', next: 'mat-khau-moi-1' } });
    expect(r.status).toBe(200);
    expect(r.json.mustChangePassword).toBe(false);
    expect((await h.call('GET', '/api/tasks', { cookie })).status).toBe(200);
    expect((await h.call('GET', '/api/me', { cookie: other.cookie })).status).toBe(401);
    const audit = await h.d1.prepare("SELECT count(*) AS n FROM audit_log WHERE action = 'auth.passwordChanged'").first<{ n: number }>();
    expect(audit?.n).toBe(1);
  });
});

describe('đổi mật khẩu: giới hạn thử mật khẩu hiện tại', () => {
  it('sai 5 lần thì 429, kể cả khi lần sau đúng; đăng nhập không bị khóa theo', async () => {
    h.resetLimiter();
    const { cookie } = await h.login('an', 'hocsinh-an-1');
    const change = (current: string) => h.call('POST', '/api/auth/password', { cookie, body: { current, next: 'mat-khau-khac-1' } });
    for (let i = 0; i < 5; i++) expect((await change('khong-dung')).status).toBe(401);
    const locked = await change('hocsinh-an-1');
    expect(locked.status).toBe(429);
    expect(locked.json).toMatchObject({ error: 'rate_limited' });
    expect(locked.json.retryAfterMs).toBeGreaterThan(0);
    expect((await h.login('an', 'hocsinh-an-1')).status).toBe(200);
    h.resetLimiter();
  });

  it('mật khẩu hiện tại đúng nhưng mật khẩu mới yếu thì không tính là lần sai', async () => {
    const { cookie } = await h.login('an', 'hocsinh-an-1');
    for (let i = 0; i < 6; i++) {
      const r = await h.call('POST', '/api/auth/password', { cookie, body: { current: 'hocsinh-an-1', next: 'ngan' } });
      expect(r.status).toBe(400);
    }
  });
});

describe('TOTP của Admin ở staging', () => {
  let cookie = '';
  let secret = '';

  it('chưa bật TOTP thì vào được phiên nhưng công cụ quản trị trả 403 totp_required', async () => {
    const r = await h.login('quantri', 'quan-tri-vien-2026', { env: staging });
    expect(r.status).toBe(200);
    expect(r.json.totpRequired).toBe(true);
    cookie = r.cookie;
    expect(cookie.startsWith('__Host-gsec_session=')).toBe(true);
    expect((await h.call('GET', '/api/admin/accounts', { cookie, env: staging })).json.error).toBe('totp_required');
  });

  it('bật TOTP: bí mật lưu mã hóa, mã đúng thì phiên này qua bước TOTP', async () => {
    const setup = await h.call('POST', '/api/admin/totp/setup', { cookie, env: staging });
    secret = setup.json.secret;
    expect(setup.json.uri).toContain('otpauth://totp/GSEC%3Aquantri');
    const row = await h.d1.prepare("SELECT totp_pending AS p FROM user WHERE username = 'quantri'").first<{ p: string }>();
    expect(row?.p.startsWith('enc:v1:')).toBe(true);
    expect((await h.call('POST', '/api/admin/totp/enable', { cookie, env: staging, body: { code: '000000' } })).status).toBe(400);
    const code = await totpCode(secret, stepAt(Date.now()));
    expect((await h.call('POST', '/api/admin/totp/enable', { cookie, env: staging, body: { code } })).status).toBe(200);
    expect((await h.call('GET', '/api/admin/accounts', { cookie, env: staging })).status).toBe(200);
    expect((await h.call('POST', '/api/admin/totp/setup', { cookie, env: staging })).status).toBe(409);
  });

  it('đăng nhập lại phải có mã; mã đã dùng không dùng lại được', async () => {
    // Thiếu mã xác thực không phải là lần sai: hỏi lại nhiều lần cũng không khóa.
    for (let i = 0; i < 6; i++) expect((await h.login('quantri', 'quan-tri-vien-2026', { env: staging })).json.error).toBe('totp_required');
    const used = await totpCode(secret, stepAt(Date.now()));
    expect((await h.login('quantri', 'quan-tri-vien-2026', { env: staging, totp: used })).json.error).toBe('invalid_totp');
    const next = await totpCode(secret, stepAt(Date.now()) + 1);
    const ok = await h.login('quantri', 'quan-tri-vien-2026', { env: staging, totp: next });
    expect(ok.status).toBe(200);
    expect(ok.json.totpRequired).toBe(false);
  });

  it('ở dev Admin chưa bật TOTP vẫn dùng được công cụ quản trị', async () => {
    await h.user('admin', 'quantri2', 'quan-tri-vien-2027');
    const r = await h.login('quantri2', 'quan-tri-vien-2027');
    expect(r.json.totpRequired).toBe(false);
    expect((await h.call('GET', '/api/admin/accounts', { cookie: r.cookie })).status).toBe(200);
  });
});
