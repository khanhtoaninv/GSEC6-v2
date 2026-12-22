// Chọn bộ ghi âm: micro thật ở HTTPS hoặc localhost. Trình duyệt không cho mở micro qua http://<IP mạng LAN>, nên
// bản dev mở trên điện thoại dùng bộ giả lập để vẫn thử được giao diện (Kế hoạch v2 12.3.2 F6).
import { browserMic, micRecorder, simulatedRecorder, type Recorder } from '@gsec/ui';

const WORKLET = '/pcm-capture.js';

export function appRecorder(dev: boolean = import.meta.env.DEV, secure: boolean = globalThis.isSecureContext): Recorder {
  return dev && !secure ? simulatedRecorder() : micRecorder(browserMic(WORKLET));
}
