// Giọng đọc có sẵn của máy (Q6 của GĐ3): đọc câu hỏi của Coach. Chỉ dùng giọng chạy trên máy (`localService`), vì một số
// giọng của trình duyệt gửi chữ lên máy chủ của hãng; máy không có giọng tiếng Anh như vậy thì App ẩn nút nghe.
export interface Voice {
  /** Có giọng dùng được chưa; danh sách giọng của trình duyệt tới sau khi mở trang. */
  ready(): boolean;
  /** Báo khi danh sách giọng đổi. */
  subscribe(fn: () => void): () => void;
  speak(text: string, onEnd: () => void): void;
  stop(): void;
}

const lang = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase();

/** Ưu tiên giọng Anh-Anh theo sách, rồi giọng tiếng Anh khác. */
export function pickVoice(voices: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const local = voices.filter((v) => v.localService && lang(v).startsWith('en'));
  return local.find((v) => lang(v) === 'en-gb') ?? local[0] ?? null;
}

/** Chậm hơn bình thường một chút cho học sinh lớp 6. */
const RATE = 0.9;

export function browserVoice(synth: SpeechSynthesis | undefined = globalThis.speechSynthesis): Voice {
  let done: (() => void) | null = null;
  const finish = () => {
    const f = done;
    done = null;
    f?.();
  };
  const stop = () => {
    synth?.cancel();
    finish();
  };
  return {
    ready: () => synth !== undefined && pickVoice(synth.getVoices()) !== null,
    subscribe(fn) {
      synth?.addEventListener('voiceschanged', fn);
      return () => synth?.removeEventListener('voiceschanged', fn);
    },
    speak(text, onEnd) {
      stop();
      const voice = synth && pickVoice(synth.getVoices());
      if (!voice) return onEnd();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = RATE;
      done = onEnd;
      // Lời đọc cũ bị hủy báo `end` muộn: chỉ lời đang đọc mới được đóng.
      u.onend = u.onerror = () => {
        if (done === onEnd) finish();
      };
      synth.speak(u);
    },
    stop,
  };
}
