import { describe, expect, it } from 'vitest';
import { fromBase64, randomBytes, timingSafeEqual, toBase64, toBase64Url, toHex } from './encoding';
import { ConfigError, decryptField, encryptField, isEncrypted, requireDataKey } from './fieldCrypto';
import { PBKDF2_ITERATIONS, checkPasswordPolicy, hashPassword, needsRehash, verifyPassword } from './password';
import {
  SESSION_IDLE_MS,
  hashToken,
  newSessionToken,
  sessionCookieName,
  sessionCookieOptions,
  sessionExpired,
} from './session';

const KEY = toBase64(new Uint8Array(32).fill(7));

describe('mã hóa nhị phân', () => {
  it('base64 khứ hồi, base64url không có + / =', () => {
    const b = new Uint8Array([251, 255, 190, 0, 1]);
    expect(fromBase64(toBase64(b))).toEqual(b);
    expect(toBase64Url(b)).not.toMatch(/[+/=]/);
    expect(toHex(new Uint8Array([0, 15, 255]))).toBe('000fff');
    expect(randomBytes(16)).toHaveLength(16);
  });
  it('so sánh hằng thời gian', () => {
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(timingSafeEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2, 0]))).toBe(false);
  });
});

describe('mật khẩu PBKDF2 (ADR 0003)', () => {
  it('băm 100.000 vòng, mang số vòng trong chuỗi lưu, muối khác nhau mỗi lần', async () => {
    const a = await hashPassword('mat-khau-dai-12');
    const b = await hashPassword('mat-khau-dai-12');
    expect(a).toMatch(new RegExp(`^pbkdf2\\$sha256\\$${PBKDF2_ITERATIONS}\\$`));
    expect(a).not.toBe(b);
    expect(await verifyPassword('mat-khau-dai-12', a)).toBe(true);
    expect(await verifyPassword('mat-khau-dai-13', a)).toBe(false);
  });
  it('chuỗi lưu hỏng thì không qua', async () => {
    expect(await verifyPassword('x', 'plain')).toBe(false);
    expect(await verifyPassword('x', 'pbkdf2$sha1$1$a$b')).toBe(false);
    expect(await verifyPassword('x', 'pbkdf2$sha256$0$AA==$AA==')).toBe(false);
  });
  it('số vòng thấp hơn mức hiện hành thì cần băm lại', async () => {
    const low = await hashPassword('abc', 1000);
    expect(needsRehash(low)).toBe(true);
    expect(await verifyPassword('abc', low)).toBe(true);
    expect(needsRehash(await hashPassword('abc'))).toBe(false);
  });
  it('quy tắc độ dài và mật khẩu phổ biến', () => {
    expect(checkPasswordPolicy('ngan', 'student')).toEqual(['tooShort']);
    expect(checkPasswordPolicy('du8kytu!', 'student')).toEqual([]);
    expect(checkPasswordPolicy('du8kytu!', 'teacher')).toEqual(['tooShort']);
    expect(checkPasswordPolicy('Password1234', 'admin')).toEqual(['common']);
    expect(checkPasswordPolicy('cay-xanh-la-muoi-hai', 'admin')).toEqual([]);
  });
});

describe('phiên', () => {
  it('token 256 bit, băm SHA-256 hex', async () => {
    const t = newSessionToken();
    expect(t).toHaveLength(43);
    expect(await hashToken(t)).toMatch(/^[0-9a-f]{64}$/);
    expect(await hashToken(t)).toBe(await hashToken(t));
  });
  it('hết hạn khi rảnh theo vai trò và hạn tối đa', () => {
    const s = { createdAt: 0, lastSeenAt: 0 };
    expect(sessionExpired(s, 'admin', SESSION_IDLE_MS.admin)).toBe(false);
    expect(sessionExpired(s, 'admin', SESSION_IDLE_MS.admin + 1)).toBe(true);
    expect(sessionExpired(s, 'student', SESSION_IDLE_MS.admin + 1)).toBe(false);
    expect(sessionExpired({ createdAt: 0, lastSeenAt: 31 * 86400_000 }, 'student', 31 * 86400_000)).toBe(true);
  });
  it('cookie HttpOnly, SameSite=Lax; ngoài dev có Secure và tiền tố __Host-', () => {
    expect(sessionCookieName('dev')).toBe('gsec_session');
    expect(sessionCookieName('production')).toBe('__Host-gsec_session');
    expect(sessionCookieOptions('staging')).toEqual({ httpOnly: true, secure: true, sameSite: 'Lax', path: '/' });
    expect(sessionCookieOptions('dev').secure).toBe(false);
  });
});

describe('mã hóa trường enc:v1 (ADR 0004)', () => {
  it('khứ hồi, IV khác nhau mỗi lần', async () => {
    const a = await encryptField('0912 345 678', KEY);
    const b = await encryptField('0912 345 678', KEY);
    expect(a).toMatch(/^enc:v1:[^:]+:[^:]+$/);
    expect(a).not.toBe(b);
    expect(isEncrypted(a)).toBe(true);
    expect(await decryptField(a, KEY)).toBe('0912 345 678');
  });
  it('giá trị cũ không có tiền tố vẫn đọc được', async () => {
    expect(await decryptField('0912', KEY)).toBe('0912');
  });
  it('khóa sai thì không giải mã được', async () => {
    const a = await encryptField('x', KEY);
    await expect(decryptField(a, toBase64(new Uint8Array(32).fill(9)))).rejects.toThrow();
  });
  it('khóa không đủ 32 byte là lỗi cấu hình', async () => {
    await expect(encryptField('x', toBase64(new Uint8Array(16)))).rejects.toThrow(ConfigError);
  });
  it('ngoài dev, thiếu DATA_KEY là lỗi; dev thì không mã hóa', async () => {
    expect(() => requireDataKey({ ENVIRONMENT: 'production' })).toThrow(ConfigError);
    expect(() => requireDataKey({ ENVIRONMENT: 'staging', DATA_KEY: '' })).toThrow(ConfigError);
    expect(requireDataKey({ ENVIRONMENT: 'dev' })).toBeNull();
    expect(requireDataKey({ ENVIRONMENT: 'production', DATA_KEY: KEY })).toBe(KEY);
    expect(await encryptField('x', null)).toBe('x');
    await expect(decryptField(await encryptField('x', KEY), null)).rejects.toThrow(ConfigError);
  });
});
