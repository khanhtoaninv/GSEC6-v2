// Xử lý âm thanh thuần của bộ ghi âm: ghép khối, đổi tần số lấy mẫu, đóng gói WAV 16 kHz mono 16-bit.
export const TARGET_RATE = 16_000;

export function joinBlocks(blocks: readonly Float32Array[], maxSamples = Infinity): Float32Array {
  const total = Math.min(maxSamples, blocks.reduce((n, b) => n + b.length, 0));
  const out = new Float32Array(total);
  let at = 0;
  for (const b of blocks) {
    if (at >= total) break;
    const part = b.subarray(0, total - at);
    out.set(part, at);
    at += part.length;
  }
  return out;
}

const PHASES = 128;
/** Số bước sóng hai bên của bộ lọc; đủ để tiếng trên 8 kHz không dội ngược vào vùng giọng nói. */
const LOBES = 8;

/** Đổi tần số bằng bộ lọc sinc có cửa sổ Hann, tính sẵn theo pha (máy điện thoại xử lý 60 giây trong chớp mắt). */
export function resample(input: Float32Array, from: number, to = TARGET_RATE): Float32Array {
  if (from === to) return input;
  const step = from / to;
  const cutoff = Math.min(1, to / from);
  const half = Math.ceil(LOBES / cutoff);
  const taps = half * 2;
  const table = Array.from({ length: PHASES }, (_, p) => {
    const row = new Float32Array(taps);
    let sum = 0;
    for (let i = 0; i < taps; i++) {
      const x = i - half + 1 - p / PHASES;
      const s = x === 0 ? 1 : Math.sin(Math.PI * x * cutoff) / (Math.PI * x * cutoff);
      const w = Math.abs(x) >= half ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * x) / half);
      row[i] = s * w;
      sum += s * w;
    }
    return row.map((v) => v / sum);
  });
  const out = new Float32Array(Math.floor(input.length / step));
  for (let n = 0; n < out.length; n++) {
    const pos = n * step;
    let base = Math.floor(pos);
    let phase = Math.round((pos - base) * PHASES);
    if (phase === PHASES) {
      phase = 0;
      base++;
    }
    const row = table[phase] as Float32Array;
    let v = 0;
    for (let i = 0; i < taps; i++) v += (row[i] as number) * (input[base - half + 1 + i] ?? 0);
    out[n] = v;
  }
  return out;
}

/** WAV PCM với đầu tệp 44 byte; API chỉ nhận đúng khuôn này. */
export function encodeWav(samples: Float32Array, rate = TARGET_RATE): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(44 + samples.length * 2);
  const v = new DataView(out.buffer);
  const tag = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i));
  };
  tag(0, 'RIFF');
  v.setUint32(4, 36 + samples.length * 2, true);
  tag(8, 'WAVEfmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  tag(36, 'data');
  v.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => {
    const c = Math.max(-1, Math.min(1, s));
    v.setInt16(44 + i * 2, Math.round(c < 0 ? c * 0x8000 : c * 0x7fff), true);
  });
  return out;
}

/** Bản thu im lặng: bản dev qua mạng LAN không mở được micro vẫn gửi chấm giả lập được. */
export function silentTake(durationMs = 1000): { wav: Blob; durationMs: number } {
  return { wav: new Blob([encodeWav(new Float32Array((TARGET_RATE * durationMs) / 1000))], { type: 'audio/wav' }), durationMs };
}
