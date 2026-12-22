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

/** Cửa sổ dò chỗ lặng và khoảng lùi tối đa khi cắt. */
const QUIET_SAMPLES = SAMPLE_RATE / 5;
const LOOK_BACK = SAMPLE_RATE * 10;

/** Vị trí lặng nhất trong khoảng [from, to) của chuỗi mẫu 16-bit (giữa cửa sổ 0,2 giây có tổng biên độ nhỏ nhất). */
function quietest(at: (i: number) => number, from: number, to: number): number {
  let best = to;
  let least = Infinity;
  for (let start = from; start + QUIET_SAMPLES <= to; start += QUIET_SAMPLES / 2) {
    let sum = 0;
    for (let i = start; i < start + QUIET_SAMPLES; i += 4) sum += Math.abs(at(i));
    if (sum <= least) {
      least = sum;
      best = start + QUIET_SAMPLES / 2;
    }
  }
  return best;
}

/** Cắt WAV đã kiểm (`wavDuration`) ở chỗ lặng thành các đoạn không quá `maxMs`, mỗi đoạn là một tệp WAV đủ đầu tệp. */
export function splitWav(bytes: Uint8Array, maxMs: number): { wav: Uint8Array; durationMs: number }[] {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const total = (bytes.byteLength - 44) / 2;
  const max = (SAMPLE_RATE * maxMs) / 1000;
  const parts: { wav: Uint8Array; durationMs: number }[] = [];
  for (let from = 0; from < total; ) {
    const end = total - from <= max ? total : quietest((i) => v.getInt16(44 + i * 2, true), from + max - Math.min(LOOK_BACK, max / 2), from + max);
    const wav = new Uint8Array(44 + (end - from) * 2);
    wav.set(bytes.subarray(0, 44));
    wav.set(bytes.subarray(44 + from * 2, 44 + end * 2), 44);
    const head = new DataView(wav.buffer);
    head.setUint32(4, wav.byteLength - 8, true);
    head.setUint32(40, wav.byteLength - 44, true);
    parts.push({ wav, durationMs: Math.round(((end - from) / SAMPLE_RATE) * 1000) });
    from = end;
  }
  return parts;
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
