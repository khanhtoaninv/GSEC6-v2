// Nhận bản ghi âm (Kế hoạch v2 12.3.3, mô hình đe dọa T7): đếm byte khi đọc, kiểm đầu tệp, đúng một định dạng.
import { AttemptApi } from '@gsec/content';

export const SAMPLE_RATE = 16_000;
const BYTES_PER_SECOND = SAMPLE_RATE * 2;
/** 60 giây WAV 16 kHz mono 16-bit là 1,92 MB. */
export const MAX_WAV_BYTES = 2_200_000;
/** Bộ ghi âm cắt theo khối nên có thể dài hơn mức tối đa một chút. */
const SLACK_MS = 500;

/** Đọc thân yêu cầu, dừng ngay khi quá cỡ (không tin `Content-Length`). Quá cỡ hoặc không có thân thì null. */
export async function readLimited(body: ReadableStream<Uint8Array> | null, max: number): Promise<Uint8Array | null> {
  if (!body) return null;
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

const tag = (v: DataView, at: number) => String.fromCharCode(v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2), v.getUint8(at + 3));

/**
 * Thời lượng (ms) của WAV PCM 16 kHz mono 16-bit đúng khuôn 44 byte đầu mà App tạo; sai bất kỳ trường nào,
 * khai sai độ dài, hoặc ngoài khoảng cho phép thì null.
 */
export function wavDuration(bytes: Uint8Array, maxMs: number = AttemptApi.RECORDING.maxMs): number | null {
  if (bytes.byteLength < 46) return null;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const data = bytes.byteLength - 44;
  const right =
    tag(v, 0) === 'RIFF' &&
    v.getUint32(4, true) === bytes.byteLength - 8 &&
    tag(v, 8) === 'WAVE' &&
    tag(v, 12) === 'fmt ' &&
    v.getUint32(16, true) === 16 &&
    v.getUint16(20, true) === 1 &&
    v.getUint16(22, true) === 1 &&
    v.getUint32(24, true) === SAMPLE_RATE &&
    v.getUint32(28, true) === BYTES_PER_SECOND &&
    v.getUint16(32, true) === 2 &&
    v.getUint16(34, true) === 16 &&
    tag(v, 36) === 'data' &&
    v.getUint32(40, true) === data &&
    data % 2 === 0;
  if (!right) return null;
  const ms = Math.round((data / BYTES_PER_SECOND) * 1000);
  return ms >= AttemptApi.RECORDING.minMs && ms <= maxMs + SLACK_MS ? ms : null;
}
