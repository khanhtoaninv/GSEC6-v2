// Bộ ghi âm THẬT (Kế hoạch v2 12.3 bước 3.4): xin quyền lúc bấm, thu PCM qua AudioWorklet, trả WAV 16 kHz mono.
// Micro tắt hẳn khi dừng, hết giờ, bỏ lần thu, chuyển sang app khác hoặc rời trang.
import { TARGET_RATE, encodeWav, joinBlocks, resample } from './pcm';
import { RecorderError, type Recorder, type RecorderFailure, type StartOptions } from './recorder';

/** Phần trình duyệt mà bộ ghi âm dùng; test thay được. */
export interface MicEnv {
  supported(): boolean;
  openMic(): Promise<MediaStream>;
  createContext(): AudioContext;
  createCapture(ctx: AudioContext, onBlock: (b: Float32Array) => void): Promise<AudioNode>;
  /** Báo khi trang bị ẩn hoặc rời đi; trả hàm gỡ. */
  onHidden(fn: () => void): () => void;
}

const FAILURES: Record<string, RecorderFailure> = {
  NotAllowedError: 'blocked',
  SecurityError: 'blocked',
  NotFoundError: 'noMic',
  OverconstrainedError: 'noMic',
  NotReadableError: 'busy',
  AbortError: 'busy',
};

export function browserMic(workletUrl: string): MicEnv {
  return {
    supported: () => typeof AudioWorkletNode !== 'undefined' && typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function',
    openMic: () => navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }),
    createContext: () => new AudioContext(),
    async createCapture(ctx, onBlock) {
      await ctx.audioWorklet.addModule(workletUrl);
      const node = new AudioWorkletNode(ctx, 'pcm-capture', { channelCount: 1, channelCountMode: 'explicit' });
      node.port.onmessage = (e: MessageEvent<Float32Array>) => onBlock(e.data);
      return node;
    },
    onHidden(fn) {
      const check = () => {
        if (document.visibilityState === 'hidden') fn();
      };
      document.addEventListener('visibilitychange', check);
      window.addEventListener('pagehide', fn);
      return () => {
        document.removeEventListener('visibilitychange', check);
        window.removeEventListener('pagehide', fn);
      };
    },
  };
}

interface Session {
  ctx: AudioContext;
  stream: MediaStream | null;
  blocks: Float32Array[];
  samples: number;
  maxSamples: number;
  offHidden: (() => void) | null;
  live: boolean;
}

export function micRecorder(env: MicEnv): Recorder {
  let cur: Session | null = null;

  /** Tắt micro và bộ âm thanh, giữ lại phần đã thu. */
  const release = (s: Session) => {
    if (!s.live) return;
    s.live = false;
    s.offHidden?.();
    s.stream?.getTracks().forEach((t) => {
      t.onended = null;
      t.stop();
    });
    s.ctx.onstatechange = null;
    void s.ctx.close().catch(() => undefined);
  };
  const cancel = () => {
    if (cur) release(cur);
    cur = null;
  };

  async function start({ maxMs, onEnd }: StartOptions = { maxMs: 60_000, onEnd: () => undefined }): Promise<void> {
    cancel();
    if (!env.supported()) throw new RecorderError('noBrowser');
    // Tạo và mở bộ âm thanh ngay trong thao tác chạm: Safari iOS khóa âm thanh nếu làm sau khi chờ xin quyền.
    let ctx: AudioContext;
    try {
      ctx = env.createContext();
    } catch {
      throw new RecorderError('fail');
    }
    void ctx.resume().catch(() => undefined);
    const s: Session = { ctx, stream: null, blocks: [], samples: 0, maxSamples: Math.round((maxMs / 1000) * ctx.sampleRate), offHidden: null, live: true };
    cur = s;
    const interrupted = () => {
      if (cur !== s || !s.live) return;
      cancel();
      onEnd('stopped');
    };
    const onBlock = (b: Float32Array) => {
      if (!s.live) return;
      s.blocks.push(b);
      s.samples += b.length;
      if (s.samples < s.maxSamples) return;
      release(s);
      onEnd('limit');
    };
    try {
      const stream = await env.openMic();
      // Học sinh đổi cách nhập hoặc rời bài trong lúc hộp xin quyền còn mở.
      if (cur !== s) {
        stream.getTracks().forEach((t) => t.stop());
        throw new RecorderError('cancelled');
      }
      s.stream = stream;
      stream.getTracks().forEach((t) => {
        t.onended = interrupted;
      });
      const node = await env.createCapture(ctx, onBlock);
      if (cur !== s) throw new RecorderError('cancelled');
      s.offHidden = env.onHidden(interrupted);
      // iOS báo "interrupted" khi có cuộc gọi hoặc app khác chiếm âm thanh.
      ctx.onstatechange = () => {
        if ((ctx.state as string) === 'interrupted') interrupted();
      };
      ctx.createMediaStreamSource(stream).connect(node);
      // Nối ra loa qua mức âm 0: Safari chỉ chạy nút có đường ra, và học sinh không nghe tiếng mình dội lại.
      const mute = ctx.createGain();
      mute.gain.value = 0;
      node.connect(mute).connect(ctx.destination);
    } catch (e) {
      if (cur === s) cancel();
      else release(s);
      if (e instanceof RecorderError) throw e;
      throw new RecorderError(FAILURES[(e as { name?: string } | null)?.name ?? ''] ?? 'fail');
    }
  }

  async function stop() {
    const s = cur;
    if (!s) throw new RecorderError('cancelled');
    release(s);
    cur = null;
    const pcm = resample(joinBlocks(s.blocks, s.maxSamples), s.ctx.sampleRate);
    return { wav: new Blob([encodeWav(pcm)], { type: 'audio/wav' }), durationMs: Math.round((pcm.length / TARGET_RATE) * 1000) };
  }

  return { start, stop, cancel };
}
