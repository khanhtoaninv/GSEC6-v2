// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { filePlayer, type AudioElement } from './filePlayer';
import { manualClock } from './testClock';

const flush = () => new Promise((r) => setTimeout(r, 0));

function fakeElement(play: () => Promise<void> = async () => undefined) {
  const el = { src: '', currentTime: 0, playbackRate: 1, ended: false, onerror: null, play: vi.fn(play), pause: vi.fn() };
  return { el, make: () => el as unknown as AudioElement };
}

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.restoreAllMocks());

describe('filePlayer', () => {
  it('bấm Play lúc chưa tải xong thì phát khi tải xong; dừng ở mốc đoạn; hết bài thì báo ended', async () => {
    const clock = manualClock();
    const { el, make } = fakeElement();
    const p = filePlayer(async () => new Blob(['x']), 10, clock, 1, make);
    const seen: { t: number; playing: boolean; ended: boolean }[] = [];
    p.subscribe((e) => seen.push(e));
    p.play(4);
    expect(el.play).not.toHaveBeenCalled();
    await flush();
    expect(el.play).toHaveBeenCalledTimes(1);
    el.currentTime = 4.2;
    clock.advance(100);
    expect(seen.at(-1)).toEqual({ t: 4, playing: false, ended: false });
    p.play();
    el.currentTime = 10;
    clock.advance(100);
    expect(seen.at(-1)).toEqual({ t: 10, playing: false, ended: true });
    expect(p.simulated).toBe(false);
  });

  it('tệp ngắn hơn mốc cuối vẫn tính là nghe hết', async () => {
    const clock = manualClock();
    const { el, make } = fakeElement();
    const p = filePlayer(async () => new Blob(['x']), 10, clock, 1, make);
    const ended = vi.fn();
    p.subscribe((e) => e.ended && ended());
    await flush();
    p.play();
    el.currentTime = 8;
    el.ended = true;
    clock.advance(100);
    expect(ended).toHaveBeenCalledTimes(1);
    expect(p.time()).toBe(10);
  });

  it('không tải được: chuyển sang giả lập và phát tiếp; trình duyệt chặn phát thì chỉ dừng', async () => {
    const clock = manualClock();
    const p = filePlayer(() => Promise.reject(new Error('404')), 10, clock, 1, fakeElement().make);
    p.play();
    await flush();
    expect(p.simulated).toBe(true);
    expect(p.playing()).toBe(true);
    p.dispose();

    const blocked = fakeElement(() => Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' })));
    const q = filePlayer(async () => new Blob(['x']), 10, clock, 1, blocked.make);
    q.play();
    await flush();
    expect(q.playing()).toBe(false);
    expect(q.simulated).toBe(false);
  });

  it('kéo khi đang phát thì phát tiếp từ chỗ mới; bỏ bộ phát thì thu hồi địa chỉ tệp', async () => {
    const clock = manualClock();
    const { el, make } = fakeElement();
    const p = filePlayer(async () => new Blob(['x']), 10, clock, 1, make);
    p.play();
    await flush();
    p.seek(6);
    expect(p.playing()).toBe(true);
    expect(el.currentTime).toBe(6);
    p.stop();
    expect(p.time()).toBe(6);
    p.dispose();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x');
    // Dùng lại sau khi bỏ: tải lại từ đầu.
    p.subscribe(() => undefined);
    await flush();
    expect(URL.createObjectURL).toHaveBeenCalledTimes(2);
  });
});
