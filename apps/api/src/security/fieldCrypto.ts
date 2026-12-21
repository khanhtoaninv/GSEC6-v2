import { fromBase64, randomBytes, toBase64 } from './encoding';
import type { AppEnvName } from '../env';

/**
 * Mã hóa trường nhạy cảm (ADR 0004): `enc:v1:<iv>:<bản mã>`, AES-256-GCM, IV 96 bit ngẫu nhiên.
 * Giá trị cũ không có tiền tố vẫn đọc được.
 */
const PREFIX = 'enc:v1:';

export class ConfigError extends Error {
  override name = 'ConfigError';
}

async function importKey(keyB64: string): Promise<CryptoKey> {
  const raw = fromBase64(keyB64);
  if (raw.length !== 32) throw new ConfigError('DATA_KEY phải là 32 byte (base64).');
  return crypto.subtle.importKey('raw', raw as BufferSource, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

/** Lấy khóa theo môi trường: ngoài `dev`, thiếu khóa là lỗi cấu hình (không âm thầm hạ cấp). */
export function requireDataKey(env: { ENVIRONMENT: AppEnvName; DATA_KEY?: string | undefined }): string | null {
  if (env.DATA_KEY) return env.DATA_KEY;
  if (env.ENVIRONMENT === 'dev') return null;
  throw new ConfigError('Thiếu DATA_KEY: đặt bằng `wrangler secret put DATA_KEY`.');
}

export async function encryptField(plain: string, keyB64: string | null): Promise<string> {
  if (keyB64 === null) return plain;
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    await importKey(keyB64),
    new TextEncoder().encode(plain),
  );
  return `${PREFIX}${toBase64(iv)}:${toBase64(new Uint8Array(ct))}`;
}

export async function decryptField(value: string, keyB64: string | null): Promise<string> {
  if (!value.startsWith(PREFIX)) return value;
  if (keyB64 === null) throw new ConfigError('Có dữ liệu đã mã hóa nhưng thiếu DATA_KEY.');
  const [ivB64, ctB64] = value.slice(PREFIX.length).split(':');
  const pt = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(ivB64 ?? '') as BufferSource },
    await importKey(keyB64),
    fromBase64(ctB64 ?? '') as BufferSource,
  );
  return new TextDecoder().decode(pt);
}

export function isEncrypted(value: string): boolean {
  return value.startsWith(PREFIX);
}
