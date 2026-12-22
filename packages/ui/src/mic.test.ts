// Bộ ghi âm thật với trình duyệt giả: định dạng WAV, đổi tần số, quyền micro, tự dừng, tắt hẳn micro.
import { describe, expect, it, vi } from 'vitest';
import { micRecorder, type MicEnv } from './mic';
import { encodeWav, joinBlocks, resample } from './pcm';
import { RecorderError } from './recorder';

const tone = (hz: number, rate: number, sec: number) => Float32Array.from({ length: Math.round(rate * sec) }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / rate));
/** Độ lớn trung bình ở đoạn giữa (bỏ hai mép của bộ lọc). */
const rms = (s: Float32Array) => {
  const mid = s.slice(Math.floor(s.length / 4), Math.floor((s.length * 3) / 4));
  return Math.sqrt(mid.reduce((a, v) => a + v * v, 0) / mid.length);
};

describe('đổi tần số lấy mẫu', () => {
  it.each([48_000, 44_100, 24_000, 8_000])('từ %i Hz: đúng độ dài, giữ nguyên tiếng nói 440 Hz', (rate) => {
    const out = resample(tone(440, rate, 1), rate);
    expect(Math.abs(out.length - 16_000)).toBeLessThanOrEqual(1);
    expect(rms(out)).toBeCloseTo(rms(tone(440, 16_000, 1)), 2);
    const want = tone(440, 16_000, 1);
    for (const i of [4000, 8001, 11_999]) expect(out[i]).toBeCloseTo(want[i] as number, 1);
  });
  it('tiếng trên 8 kHz bị lọc bỏ, không dội vào vùng giọng nói', () => {
    expect(rms(resample(tone(12_000, 48_000, 0.5), 48_000))).toBeLessThan(0.005);
  });
  it('đúng 16 kHz sẵn thì giữ nguyên', () => {
    const s = tone(440, 16_000, 0.1);
    expect(resample(s, 16_000)).toBe(s);
  });
});

describe('WAV', () => {
  it('đầu tệp đúng khuôn API nhận; mẫu vượt mức bị chặn ở ±1', () => {
    const w = encodeWav(Float32Array.from([0, 1, -1, 2, -2, 0.5]));
    const v = new DataView(w.buffer);
    expect(new TextDecoder().decode(w.slice(0, 4)) + new TextDecoder().decode(w.slice(8, 16))).toBe('RIFFWAVEfmt ');
    expect([v.getUint32(4, true), v.getUint16(20, true), v.getUint16(22, true), v.getUint32(24, true), v.getUint32(28, true), v.getUint16(34, true), v.getUint32(40, true)]).toEqual([48, 1, 1, 16_000, 32_000, 16, 12]);
    expect([0, 1, 2, 3, 4, 5].map((i) => v.getInt16(44 + i * 2, true))).toEqual([0, 32767, -32768, 32767, -32768, 16384]);
  });
  it('ghép khối và cắt ở số mẫu tối đa', () => {
    const blocks = [Float32Array.from([1, 2]), Float32Array.from([3, 4]), Float32Array.from([5])];
    expect([...joinBlocks(blocks)]).toEqual([1, 2, 3, 4, 5]);
    expect([...joinBlocks(blocks, 3)]).toEqual([1, 2, 3]);
  });
});

function fakeBrowser(over: Partial<MicEnv> = {}, rate = 48_000) {
  const track = { stop: vi.fn(), onended: null as (() => void) | null };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  const gain = { gain: { value: 1 }, connect: vi.fn() };
  const ctx = {
    sampleRate: rate,
    state: 'running',
    onstatechange: null as (() => void) | null,
    destination: {},
    resume: vi.fn(async () => undefined),
    close: vi.fn(async () => undefined),
    createMediaStreamSource: () => ({ connect: vi.fn() }),
    createGain: () => gain,
  };
  let onBlock: (b: Float32Array) => void = () => undefined;
  let hide: (() => void) | null = null;
  const env: MicEnv = {
    supported: () => true,
    openMic: async () => stream,
    createContext: () => ctx as unknown as AudioContext,
    createCapture: async (_, fn) => {
      onBlock = fn;
      return { connect: (n: unknown) => n } as unknown as AudioNode;
    },
    onHidden: (fn) => {
      hide = fn;
      return () => void (hide = null);
    },
    ...over,
  };
  return { rec: micRecorder(env), track, ctx, gain, stream, feed: (sec: number) => onBlock(new Float32Array(Math.round(rate * sec)).fill(0.1)), hide: () => hide?.(), hidden: () => hide };
}
const opts = (onEnd = vi.fn(), maxMs = 60_000) => ({ maxMs, onEnd });
const failing = (name: string) => fakeBrowser({ openMic: async () => Promise.reject(Object.assign(new Error('x'), { name })) });

describe('bộ ghi âm', () => {
  it('thu rồi dừng: WAV đúng thời lượng, micro và bộ âm thanh tắt hẳn, không dội tiếng ra loa', async () => {
    const b = fakeBrowser();
    await b.rec.start(opts());
    b.feed(1);
    b.feed(0.5);
    expect(b.track.stop).not.toHaveBeenCalled();
    const take = await b.rec.stop();
    expect(take?.durationMs).toBe(1500);
    expect(take?.wav.type).toBe('audio/wav');
    expect(take?.wav.size).toBe(44 + 24_000 * 2);
    expect(b.track.stop).toHaveBeenCalledTimes(1);
    expect(b.ctx.close).toHaveBeenCalledTimes(1);
    expect(b.gain.gain.value).toBe(0);
    expect(b.hidden()).toBeNull();
    await expect(b.rec.stop()).rejects.toMatchObject({ kind: 'cancelled' });
  });

  it('hết giờ: tắt micro ngay, báo một lần, bản thu cắt đúng mức', async () => {
    const b = fakeBrowser();
    const onEnd = vi.fn();
    await b.rec.start(opts(onEnd, 2000));
    b.feed(1.5);
    b.feed(1.5);
    b.feed(1);
    expect(onEnd.mock.calls).toEqual([['limit']]);
    expect(b.track.stop).toHaveBeenCalled();
    expect((await b.rec.stop())?.durationMs).toBe(2000);
  });

  it.each([
    ['rời trang', (b: ReturnType<typeof fakeBrowser>) => b.hide()],
    ['rút micro', (b: ReturnType<typeof fakeBrowser>) => b.track.onended?.()],
    [
      'iOS ngắt vì cuộc gọi',
      (b: ReturnType<typeof fakeBrowser>) => {
        b.ctx.state = 'interrupted';
        b.ctx.onstatechange?.();
      },
    ],
  ])('%s: tắt micro, bỏ bản thu, báo stopped', async (_, interrupt) => {
    const b = fakeBrowser();
    const onEnd = vi.fn();
    await b.rec.start(opts(onEnd));
    b.feed(1);
    interrupt(b);
    expect(onEnd.mock.calls).toEqual([['stopped']]);
    expect(b.track.stop).toHaveBeenCalled();
    await expect(b.rec.stop()).rejects.toBeInstanceOf(RecorderError);
  });

  it.each([
    ['NotAllowedError', 'blocked'],
    ['NotFoundError', 'noMic'],
    ['NotReadableError', 'busy'],
    ['TypeError', 'fail'],
  ])('%s → %s, bộ âm thanh được đóng', async (name, kind) => {
    const b = failing(name);
    await expect(b.rec.start(opts())).rejects.toMatchObject({ kind });
    expect(b.ctx.close).toHaveBeenCalled();
  });

  it('trình duyệt không ghi âm được; không tạo được bộ âm thanh; không tải được worklet', async () => {
    await expect(fakeBrowser({ supported: () => false }).rec.start(opts())).rejects.toMatchObject({ kind: 'noBrowser' });
    const noCtx = fakeBrowser({
      createContext: () => {
        throw new Error('x');
      },
    });
    await expect(noCtx.rec.start()).rejects.toMatchObject({ kind: 'fail' });
    const noWorklet = fakeBrowser({ createCapture: async () => Promise.reject(new Error('CSP')) });
    await expect(noWorklet.rec.start(opts())).rejects.toMatchObject({ kind: 'fail' });
    expect(noWorklet.track.stop).toHaveBeenCalled();
  });

  it('bỏ lần thu khi hộp xin quyền còn mở: cho phép sau đó thì micro bị tắt ngay', async () => {
    let allow: (s: MediaStream) => void = () => undefined;
    const b = fakeBrowser({ openMic: () => new Promise((r) => (allow = r)) });
    const started = b.rec.start(opts());
    b.rec.cancel();
    allow(b.stream);
    await expect(started).rejects.toMatchObject({ kind: 'cancelled' });
    expect(b.track.stop).toHaveBeenCalledTimes(1);
    expect(b.ctx.close).toHaveBeenCalledTimes(1);
  });
});
