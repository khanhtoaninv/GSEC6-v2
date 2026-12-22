// Đồng hồ giả cho test bộ phát audio giả lập (dùng chung cho các gói giao diện).
import type { Clock } from './audio';

export function manualClock() {
  let t = 0;
  const timers = new Set<{ ms: number; fn: () => void; next: number }>();
  const clock: Clock & { advance(ms: number): void } = {
    now: () => t,
    every(ms, fn) {
      const timer = { ms, fn, next: t + ms };
      timers.add(timer);
      return () => timers.delete(timer);
    },
    advance(ms) {
      const end = t + ms;
      for (;;) {
        const due = [...timers].filter((x) => x.next <= end).sort((a, b) => a.next - b.next)[0];
        if (!due) break;
        t = due.next;
        due.next += due.ms;
        due.fn();
      }
      t = end;
    },
  };
  return clock;
}
