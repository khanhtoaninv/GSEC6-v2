// Giao diện bộ ghi âm và bản GIẢ LẬP. Bản thật: mic.ts. Bản giả lập không xin quyền micro, không thu tiếng;
// chỉ dùng khi chạy dev qua mạng LAN không có HTTPS (Kế hoạch v2 12.3.2 F6).
import { realClock, type Clock } from './audio';

/** Một lần thu: WAV 16 kHz mono, giữ trong bộ nhớ máy để nghe lại. */
export interface Take {
  wav: Blob;
  durationMs: number;
}

export interface StartOptions {
  maxMs: number;
  /** Tự kết thúc: hết giờ (`limit`, gọi `stop()` để lấy bản thu) hoặc bị ngắt (`stopped`, đã bỏ bản thu). */
  onEnd: (why: 'limit' | 'stopped') => void;
}

export interface Recorder {
  /** Bắt đầu thu. Bộ thật trả Promise vì phải xin quyền; lỗi là `RecorderError`. */
  start(opts?: StartOptions): void | Promise<void>;
  /** Dừng và trả bản thu; bản giả lập trả null (không có tiếng để gửi đi). */
  stop(): Promise<Take | null>;
  /** Bỏ lần thu đang chạy, tắt micro. */
  cancel(): void;
}

/** Lý do không thu được, trùng khóa chữ `rec.*`; `cancelled` là tự bỏ, không cần báo. */
export type RecorderFailure = 'noBrowser' | 'blocked' | 'noMic' | 'busy' | 'fail' | 'cancelled';

export class RecorderError extends Error {
  override name = 'RecorderError';
  constructor(readonly kind: RecorderFailure) {
    super(kind);
  }
}

export function simulatedRecorder(clock: Clock = realClock, convertMs = 800): Recorder {
  let off: (() => void) | null = null;
  const cancel = () => {
    off?.();
    off = null;
  };
  return {
    start: cancel,
    stop: () =>
      new Promise((resolve) => {
        cancel();
        off = clock.every(convertMs, () => {
          cancel();
          resolve(null);
        });
      }),
    cancel,
  };
}
