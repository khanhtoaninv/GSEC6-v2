// Bộ phát tệp audio thật (Spec 11.2), cùng giao diện với bộ giả lập. Tải cả tệp một lần rồi phát từ bộ nhớ máy, nên kéo tới
// đâu cũng được và Safari không cần máy chủ trả từng đoạn. Tải hoặc phát không được thì chuyển sang bộ giả lập và
// `simulated` thành true, để học sinh thấy dòng "audio is simulated" thay vì bị kẹt ở lượt nghe đầu.
import { realClock, simulatedPlayer, type Clock, type Player } from './audio';

type Listener = Parameters<Player['subscribe']>[0];
/** Phần của thẻ `<audio>` mà bộ phát dùng (test thay được). */
export type AudioElement = Pick<HTMLAudioElement, 'src' | 'currentTime' | 'playbackRate' | 'ended' | 'play' | 'pause' | 'onerror'>;

const MAX_RATE = 16;

export function filePlayer(load: () => Promise<Blob>, duration: number, clock: Clock = realClock, rate = 1, make: () => AudioElement = () => new Audio()): Player {
  const el = make();
  const subs = new Set<Listener>();
  let url: string | null = null;
  let backup: Player | null = null;
  /** Số lần mở tệp; lần tải cũ xong muộn thì bỏ qua. 0 là chưa mở. */
  let turn = 0;
  let opened = false;
  /** Lần phát gần nhất: kéo thanh phát làm lời hứa của lần trước bị hủy, không được dừng lần đang phát. */
  let runs = 0;
  /** Đang phát, hoặc đã bấm Play và chờ tải xong. */
  let on = false;
  let pos = 0;
  let until = duration;
  let stopTick: (() => void) | null = null;

  const emit = (ended = false) => subs.forEach((f) => f({ t: pos, playing: on, ended }));
  const halt = () => {
    on = false;
    stopTick?.();
    stopTick = null;
    if (url) el.pause();
  };
  const fail = () => {
    if (!opened || backup) return;
    const resume = on;
    halt();
    backup = simulatedPlayer(duration, clock, rate);
    backup.subscribe((e) => subs.forEach((f) => f(e)));
    backup.seek(pos);
    if (resume) backup.play(until);
  };
  const tick = () => {
    // Tệp có thể ngắn hơn mốc cuối người soạn ghi: hết tệp cũng là nghe hết.
    const over = el.ended;
    pos = Math.min(until, el.currentTime);
    if (pos < until && !over) return emit();
    const finished = over || until >= duration;
    if (finished) pos = duration;
    halt();
    emit(finished);
  };
  const run = () => {
    el.currentTime = pos;
    el.playbackRate = Math.min(rate, MAX_RATE);
    stopTick ??= clock.every(100, tick);
    const mine = ++runs;
    el.play().catch((e: unknown) => {
      if (!opened || !on || mine !== runs) return;
      // Trình duyệt chỉ cho phát ngay trong thao tác chạm: để học sinh bấm Play lần nữa.
      if (e instanceof Error && (e.name === 'NotAllowedError' || e.name === 'AbortError')) {
        halt();
        emit();
      } else fail();
    });
  };

  /** Tải tệp khi có nơi dùng tới; bỏ bộ phát rồi dùng lại (React chạy lại effect lúc dev) thì tải lại. */
  const open = () => {
    if (opened) return;
    opened = true;
    const mine = ++turn;
    load().then(
      (blob) => {
        if (mine !== turn || !opened) return;
        url = URL.createObjectURL(blob);
        el.onerror = fail;
        el.src = url;
        if (on) run();
      },
      () => {
        if (mine === turn) fail();
      },
    );
  };

  const player: Player = {
    duration,
    get simulated() {
      return backup !== null;
    },
    time: () => backup?.time() ?? pos,
    playing: () => backup?.playing() ?? on,
    play(u) {
      if (backup) return backup.play(u);
      if (on) return;
      open();
      if (pos >= duration) pos = 0;
      until = Math.min(duration, u ?? duration);
      on = true;
      if (url) run();
      emit();
    },
    stop() {
      if (backup) return backup.stop();
      if (!on) return;
      if (url) pos = Math.min(until, el.currentTime);
      halt();
      emit();
    },
    seek(t) {
      if (backup) return backup.seek(t);
      const wasPlaying = on;
      halt();
      pos = Math.max(0, Math.min(duration, t));
      if (wasPlaying) player.play();
      else emit();
    },
    subscribe(fn) {
      open();
      subs.add(fn);
      return () => subs.delete(fn);
    },
    dispose() {
      halt();
      opened = false;
      backup?.dispose();
      backup = null;
      subs.clear();
      el.onerror = null;
      if (url) URL.revokeObjectURL(url);
      url = null;
    },
  };
  return player;
}
