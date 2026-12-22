import { describe, expect, it } from 'vitest';
import { readLimited } from './body';
import { splitWav, wavDuration } from './wav';
import { wavOf } from '../../test/helpers/wav';

const edit = (at: number, value: number) => {
  const w = wavOf(1000);
  w[at] = value;
  return w;
};

describe('kiểm WAV', () => {
  it('đúng khuôn thì trả thời lượng', () => {
    expect(wavDuration(wavOf(1000))).toBe(1000);
    expect(wavDuration(wavOf(60_000))).toBe(60_000);
  });
  it.each([
    ['trống', new Uint8Array()],
    ['HTML đội lốt', new TextEncoder().encode(`<html>${'x'.repeat(40_000)}`)],
    ['không phải RIFF', edit(0, 0x58)],
    ['nén (không phải PCM)', edit(20, 3)],
    ['hai kênh', edit(22, 2)],
    ['8 kHz', edit(24, 0x40)],
    ['8 bit', edit(34, 8)],
    ['khai sai độ dài', edit(40, 1)],
    ['cắt cụt', wavOf(1000).slice(0, 20_000)],
    ['quá ngắn', wavOf(200)],
    ['quá dài', wavOf(61_000)],
  ])('%s thì từ chối', (_, bytes) => {
    expect(wavDuration(bytes)).toBeNull();
  });
});

describe('cắt bản ghi dài ở chỗ lặng (F2 của GĐ3)', () => {
  /** Tiếng đều, riêng [from, to) giây là lặng. */
  const speech = (sec: number, from: number, to: number) => {
    const w = wavOf(sec * 1000);
    const v = new DataView(w.buffer);
    for (let i = 0; i < sec * 16_000; i++) if (i < from * 16_000 || i >= to * 16_000) v.setInt16(44 + i * 2, i % 2 ? 9000 : -9000, true);
    return w;
  };
  it('bản ngắn giữ nguyên', () => {
    const w = speech(20, 5, 6);
    expect(splitWav(w, 30_000)).toEqual([{ wav: w, durationMs: 20_000 }]);
  });
  it('cắt trong khoảng lặng, mỗi đoạn là WAV hợp lệ không quá 30 giây, không mất tiếng', () => {
    const w = speech(45, 24, 25);
    const parts = splitWav(w, 30_000);
    expect(parts).toHaveLength(2);
    expect(parts[0]?.durationMs).toBeGreaterThan(24_000);
    expect(parts[0]?.durationMs).toBeLessThan(25_000);
    for (const p of parts) expect(wavDuration(p.wav, 30_000)).toBe(p.durationMs);
    const joined = parts.flatMap((p) => [...p.wav.subarray(44)]);
    expect(joined.length).toBe(w.length - 44);
    expect(Buffer.from(joined).equals(Buffer.from(w.subarray(44)))).toBe(true);
  });
  it('60 giây không có chỗ lặng vẫn cắt được, đoạn nào cũng đủ ngắn', () => {
    const parts = splitWav(speech(60, 0, 0), 30_000);
    for (const p of parts) expect(p.durationMs).toBeLessThanOrEqual(30_000);
    expect(parts.reduce((n, p) => n + p.durationMs, 0)).toBe(60_000);
  });
});

describe('đọc thân có giới hạn', () => {
  const stream = (sizes: number[], onCancel = () => undefined) => {
    let i = 0;
    return new ReadableStream<Uint8Array>({
      pull(c) {
        const n = sizes[i++];
        if (n === undefined) c.close();
        else c.enqueue(new Uint8Array(n).fill(i));
      },
      cancel: onCancel,
    });
  };
  it('ghép các khối đúng thứ tự', async () => {
    expect([...((await readLimited(stream([2, 1]), 10)) ?? [])]).toEqual([1, 1, 2]);
    expect(await readLimited(null, 10)).toBeNull();
  });
  it('quá cỡ thì ngừng đọc ngay', async () => {
    let cancelled = false;
    const endless = stream(Array(1000).fill(6), () => void (cancelled = true));
    expect(await readLimited(endless, 10)).toBeNull();
    expect(cancelled).toBe(true);
  });
});
