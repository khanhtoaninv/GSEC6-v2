import { describe, expect, it } from 'vitest';
import { base32Decode, base32Encode, newTotpSecret, otpauthUri, stepAt, totpCode, verifyTotp } from './totp';

// Vector chuẩn RFC 6238 (SHA-1, khóa "12345678901234567890").
const RFC_SECRET = base32Encode(new TextEncoder().encode('12345678901234567890'));

describe('TOTP', () => {
  it('base32 khứ hồi', () => {
    const b = new Uint8Array([1, 2, 3, 250, 99]);
    expect(base32Decode(base32Encode(b))).toEqual(b);
    expect(() => base32Decode('!!')).toThrow();
    expect(newTotpSecret()).toMatch(/^[A-Z2-7]{32}$/);
  });
  it('khớp vector RFC 6238', async () => {
    expect(await totpCode(RFC_SECRET, stepAt(59_000))).toBe('287082');
    expect(await totpCode(RFC_SECRET, stepAt(1_111_111_109_000))).toBe('081804');
  });
  it('nhận lệch ±1 bước, chặn mã dùng lại và mã sai thể thức', async () => {
    const now = 1_111_111_109_000;
    const prev = await totpCode(RFC_SECRET, stepAt(now) - 1);
    const step = await verifyTotp(RFC_SECRET, prev, now, null);
    expect(step).toBe(stepAt(now) - 1);
    expect(await verifyTotp(RFC_SECRET, prev, now, step)).toBeNull();
    expect(await verifyTotp(RFC_SECRET, '12345', now, null)).toBeNull();
    expect(await verifyTotp(RFC_SECRET, '000000', now, null)).toBeNull();
  });
  it('URI cho ứng dụng xác thực', () => {
    expect(otpauthUri('ABC', 'admin')).toBe(
      'otpauth://totp/GSEC%3Aadmin?secret=ABC&issuer=GSEC&algorithm=SHA1&digits=6&period=30',
    );
  });
});
