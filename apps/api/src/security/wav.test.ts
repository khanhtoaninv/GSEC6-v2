import { describe, expect, it } from 'vitest';
import { readLimited, wavDuration } from './wav';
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
