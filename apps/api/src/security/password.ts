import { fromBase64, randomBytes, timingSafeEqual, toBase64 } from './encoding';

/**
 * Băm mật khẩu PBKDF2-SHA256 (ADR 0003). Định dạng lưu mang số vòng để băm lại sau:
 * `pbkdf2$sha256$<vòng>$<muối base64>$<băm base64>`.
 */
export const PBKDF2_ITERATIONS = 100_000;
const KEY_BITS = 256;
const enc = new TextEncoder();

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(salt), iterations },
    key,
    KEY_BITS,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string, iterations = PBKDF2_ITERATIONS): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, iterations);
  return `pbkdf2$sha256$${iterations}$${toBase64(salt)}$${toBase64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 5 || parts[0] !== 'pbkdf2' || parts[1] !== 'sha256') return false;
  const iterations = Number(parts[2]);
  if (!Number.isInteger(iterations) || iterations < 1) return false;
  const expected = fromBase64(parts[4] as string);
  const actual = await derive(password, fromBase64(parts[3] as string), iterations);
  return timingSafeEqual(actual, expected);
}

/** Cần băm lại khi số vòng đã lưu thấp hơn mức hiện hành. */
export function needsRehash(stored: string): boolean {
  return Number(stored.split('$')[2]) < PBKDF2_ITERATIONS;
}

/** Mật khẩu phổ biến bị chặn với Giáo viên và Admin (ADR 0003). Danh sách ngắn, mở rộng sau. */
const COMMON = new Set([
  '123456789012',
  'password1234',
  'qwertyuiop12',
  '111111111111',
  'abc123456789',
  'matkhau12345',
  'admin1234567',
  'iloveyou1234',
  'gsec12345678',
  '1234567890ab',
]);

export type PasswordProblem = 'tooShort' | 'common' | 'same';

/**
 * Quy tắc mật khẩu: Giáo viên/Admin ≥ 12 ký tự và không nằm trong danh sách phổ biến (ADR 0003);
 * học sinh ≥ 8 ký tự [Chốt 2026-12-21, Kế hoạch v2 12.1 Q3].
 */
export function checkPasswordPolicy(password: string, role: 'student' | 'teacher' | 'admin'): PasswordProblem[] {
  const min = role === 'student' ? 8 : 12;
  const problems: PasswordProblem[] = [];
  if ([...password].length < min) problems.push('tooShort');
  if (role !== 'student' && COMMON.has(password.toLowerCase())) problems.push('common');
  return problems;
}
