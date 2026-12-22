import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { oversized } from './check-file-size.mjs';
import { privateStrings, scanBundle } from './lib/bundleSecrets';
import { loadContent } from './lib/content';

const tmp = mkdtempSync(join(tmpdir(), 'gsec-bundle-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe('check-bundle-secrets', () => {
  const secrets = privateStrings(loadContent().map((f) => f.data));

  it('lấy được chuỗi riêng từ nội dung (câu đầy đủ, câu đúng, câu mẫu)', () => {
    expect(secrets).toContain('I use a ruler to draw a straight line.');
    expect(secrets).toContain('His name is Nam.');
    expect(secrets).not.toContain('activity');
  });

  it('bản build sạch thì không có gì', () => {
    writeFileSync(join(tmp, 'clean.js'), 'console.log("Ready · enter a code")');
    expect(scanBundle(tmp, secrets)).toEqual([]);
  });

  it('chặn một đáp án cài thử vào bản build học sinh', () => {
    writeFileSync(join(tmp, 'leak.js'), 'const a = {"text":"Our school has a large playground."}');
    const f = scanBundle(tmp, secrets);
    expect(f.map((x) => x.what)).toContain('chuỗi "Our school has a large playground."');
  });

  it('chặn tên trường chỉ phần riêng mới có, kể cả chuỗi có ký tự cần thoát', () => {
    writeFileSync(join(tmp, 'leak2.js'), 'x.fullLines=[];y="Lan\'s notes"');
    writeFileSync(join(tmp, 'leak3.js'), 'z="Nam doesn\'t play football at break time."');
    const what = scanBundle(tmp, secrets).map((x) => x.what);
    expect(what).toContain('trường fullLines');
    expect(what.some((w) => w.startsWith('chuỗi "Nam doesn'))).toBe(true);
  });
});

describe('check-file-size', () => {
  it('báo tệp quá 450 dòng, bỏ qua migration', () => {
    const long = 'x\n'.repeat(451);
    const files = { 'a.ts': long, 'b.ts': 'x\n'.repeat(450), 'apps/api/src/db/migrations/0.sql': long };
    const read = (f: string) => files[f as keyof typeof files];
    expect(oversized(Object.keys(files), read)).toEqual([{ f: 'a.ts', n: 451 }]);
  });
});

describe('services', async () => {
  const { applyChanges, configOf, configSql } = await import('./services');
  const cur = configOf([{ key: 'limits', value: '{"aiPerDay":50}' }]);

  it('đọc cấu hình đã lưu, phần thiếu lấy mặc định', () => {
    expect(cur).toEqual({ services: { ai: 'simulated', stt: 'simulated', pronunciation: 'simulated', zalo: 'simulated' }, limits: { aiPerTask: 30, aiPerDay: 50, audioSecondsPerDay: 900 } });
  });
  it('đổi nguồn và hạn mức; sai tên hoặc giá trị thì báo, không đổi', () => {
    const next = applyChanges(cur, ['stt=off', 'aiPerTask=5']);
    expect(next).toMatchObject({ services: { stt: 'off', ai: 'simulated' }, limits: { aiPerTask: 5, aiPerDay: 50 } });
    if (typeof next !== 'string') expect(configSql(next, 1)).toContain('"stt":"off"');
    for (const bad of ['stt=azure', 'tts=off', 'aiPerDay=-1', 'aiPerDay=']) expect(typeof applyChanges(cur, [bad])).toBe('string');
  });
});

describe('account-create', async () => {
  const { accountSql, parseArgs, tempPassword } = await import('./account-create');

  it('kiểm tham số: vai trò và tên đăng nhập', () => {
    expect(parseArgs(['student', 'AnhN', 'Nguyễn Anh'])).toEqual({ role: 'student', username: 'anhn', fullName: 'Nguyễn Anh' });
    expect(parseArgs(['student', 'an'])).toMatch(/Tên đăng nhập/);
    expect(parseArgs(['boss', 'an'])).toMatch(/Vai trò/);
    expect(parseArgs(['student', 'có dấu'])).toMatch(/Tên đăng nhập/);
  });

  it('mật khẩu tạm đủ dài, không có chữ dễ nhầm', () => {
    const p = tempPassword(16);
    expect(p).toHaveLength(16);
    expect(p).not.toMatch(/[01lIoO]/);
  });

  it('SQL tạo tài khoản: chỉ có băm, bắt đổi mật khẩu, có hồ sơ học sinh và audit', async () => {
    const sql = await accountSql({ role: 'student', username: 'an', fullName: "O'Neil" }, 'mat-khau-tam');
    expect(sql).toContain('INSERT INTO "user"');
    expect(sql).toContain('pbkdf2$sha256$');
    expect(sql).not.toContain('mat-khau-tam');
    expect(sql).toContain(`'O''Neil'`);
    expect(sql).toContain('account.create');
    await expect(accountSql({ role: 'admin', username: 'qt', fullName: null }, 'ngan')).rejects.toThrow();
  });
});
