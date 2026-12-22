// Bộ phát audio. GĐ1 chỉ có audio GIẢ LẬP (Spec 16.2: chưa có audio thật): đồng hồ chạy theo độ dài bài,
// không phát tiếng. Khi có tệp audio thật sẽ thêm bộ phát dùng thẻ <audio> cùng giao diện này.
export interface Player {
  readonly duration: number;
  readonly simulated: boolean;
  time(): number;
  playing(): boolean;
  /** Phát từ vị trí hiện tại; `until` (giây) thì dừng ở đó. */
  play(until?: number): void;
  stop(): void;
  seek(t: number): void;
  /** Báo mỗi khi thời gian, trạng thái phát đổi, hoặc phát hết (`ended`). */
  subscribe(fn: (e: { t: number; playing: boolean; ended: boolean }) => void): () => void;
  dispose(): void;
}

export interface Clock {
  now(): number;
  every(ms: number, fn: () => void): () => void;
}

export const realClock: Clock = {
  now: () => performance.now(),
  every: (ms, fn) => {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  },
};

/** Bộ phát giả lập: đồng hồ chạy từ 0 tới `duration` giây, `rate` lần nhanh hơn thời gian thật. */
export function simulatedPlayer(duration: number, clock: Clock = realClock, rate = 1): Player {
  let pos = 0;
  let startAt = 0;
  let startPos = 0;
  let until = duration;
  let stopTick: (() => void) | null = null;
  const subs = new Set<(e: { t: number; playing: boolean; ended: boolean }) => void>();
  const emit = (ended = false) => subs.forEach((f) => f({ t: pos, playing: stopTick !== null, ended }));
  const halt = () => {
    stopTick?.();
    stopTick = null;
  };
  const tick = () => {
    pos = Math.min(until, startPos + ((clock.now() - startAt) / 1000) * rate);
    if (pos >= until) {
      halt();
      emit(until >= duration);
      return;
    }
    emit();
  };
  return {
    duration,
    simulated: true,
    time: () => pos,
    playing: () => stopTick !== null,
    play(u) {
      if (stopTick) return;
      if (pos >= duration) pos = 0;
      until = Math.min(duration, u ?? duration);
      startAt = clock.now();
      startPos = pos;
      stopTick = clock.every(100, tick);
      emit();
    },
    stop() {
      if (!stopTick) return;
      tick();
      halt();
      emit();
    },
    seek(t) {
      const wasPlaying = stopTick !== null;
      halt();
      pos = Math.max(0, Math.min(duration, t));
      if (wasPlaying) this.play();
      else emit();
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    dispose() {
      halt();
      subs.clear();
    },
  };
}

export function formatTime(t: number): string {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
