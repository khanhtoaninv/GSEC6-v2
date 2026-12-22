// Bộ ghi âm có chuyển giọng nói thành chữ. GĐ2 chỉ có bộ GIẢ LẬP (Kế hoạch v2 12.2 bước 2.8): không xin
// quyền micro, không thu tiếng, trả chữ trống để học sinh tự gõ câu vừa nói. GĐ3 thay bằng bộ thật cùng giao diện.
import { realClock, type Clock } from './audio';

export interface Recorder {
  /** Giả lập thì ô You said nhắc học sinh gõ câu vừa nói. */
  readonly simulated: boolean;
  start(): void;
  /** Dừng thu và chuyển thành chữ. */
  stop(): Promise<string>;
  /** Bỏ lần thu hoặc lần chuyển đang chạy. */
  cancel(): void;
}

export function simulatedRecorder(clock: Clock = realClock, convertMs = 800): Recorder {
  let off: (() => void) | null = null;
  const cancel = () => {
    off?.();
    off = null;
  };
  return {
    simulated: true,
    start: cancel,
    stop: () =>
      new Promise((resolve) => {
        cancel();
        off = clock.every(convertMs, () => {
          cancel();
          resolve('');
        });
      }),
    cancel,
  };
}
