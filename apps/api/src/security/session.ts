import { randomBytes, toBase64Url, toHex } from './encoding';
import type { AppEnvName } from '../env';

/** Token phiên 256 bit (Kế hoạch v2 mục 8.1); chỉ lưu băm SHA-256 trong D1. */
export function newSessionToken(): string {
  return toBase64Url(randomBytes(32));
}

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return toHex(new Uint8Array(digest));
}

/**
 * Hết hạn khi rảnh: nhân viên 8 giờ (Kế hoạch v2 mục 8.1);
 * học sinh 30 ngày [Chốt 2026-12-21, Kế hoạch v2 12.1 Q3]. Hạn tối đa 30 ngày kể cả khi dùng liên tục.
 */
export const SESSION_IDLE_MS = {
  student: 30 * 24 * 3600_000,
  teacher: 8 * 3600_000,
  admin: 8 * 3600_000,
} as const;
export const SESSION_MAX_MS = 30 * 24 * 3600_000;

export function sessionExpired(
  s: { createdAt: number; lastSeenAt: number },
  role: keyof typeof SESSION_IDLE_MS,
  now: number,
): boolean {
  return now - s.lastSeenAt > SESSION_IDLE_MS[role] || now - s.createdAt > SESSION_MAX_MS;
}

/** Tên cookie: `__Host-` buộc Secure, Path=/ và không có Domain (ADR 0001) ngoài `dev`. */
export function sessionCookieName(env: AppEnvName): string {
  return env === 'dev' ? 'gsec_session' : '__Host-gsec_session';
}

export function sessionCookieOptions(env: AppEnvName) {
  return {
    httpOnly: true,
    secure: env !== 'dev',
    sameSite: 'Lax' as const,
    path: '/',
  };
}
