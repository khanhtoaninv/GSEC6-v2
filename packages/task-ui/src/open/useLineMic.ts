// Mic nhỏ của biểu mẫu (Spec 8.5): nói để điền chữ vào một dòng, sửa được trước khi nộp. Cả thẻ dùng chung một bộ ghi âm
// nên mỗi lúc chỉ một mic chạy.
import { AttemptApi } from '@gsec/content';
import { realClock, type Recorder } from '@gsec/ui';
import { useRef, useState } from 'react';
import { tx } from '../common/text';
import { codeOf, useRecording } from '../common/useRecording';
import type { TaskCtx } from '../types';

/** Bộ ghi âm thay thế khi máy không có: không bao giờ được bấm vì mic bị ẩn. */
const NO_RECORDER: Recorder = { start: () => undefined, stop: async () => null, cancel: () => undefined };

function lineProblem(e: unknown): string {
  return codeOf(e) === 'rate_limited' ? 'form.micLimit' : 'form.micDown';
}

export interface LineMic {
  /** Dòng đang dùng mic; null khi mic rảnh. */
  line: number | null;
  recording: boolean;
  /** Chữ báo dưới biểu mẫu: đang thu, đang chuyển, hoặc lỗi. */
  text: string | null;
  toggle: (line: number) => void;
}

/** Trả null khi máy không ghi âm được: biểu mẫu chỉ còn gõ. */
export function useLineMic(ctx: TaskCtx, active: boolean, onHeard: (line: number, text: string) => void): LineMic | null {
  const { texts, recorder } = ctx;
  const target = useRef(0);
  const [line, setLine] = useState(0);
  const [simulated, setSimulated] = useState(false);
  const rec = useRecording<{ text: string; simulated: boolean }>({
    recorder: recorder ?? NO_RECORDER,
    clock: ctx.clock ?? realClock,
    maxMs: AttemptApi.RECORDING.readMaxMs,
    active,
    noSpeech: 'input.noSpeech',
    onStart: () => {
      ctx.onActivity?.();
      setSimulated(false);
    },
    async send(take) {
      if (!take) return { ok: { text: '', simulated: true } };
      try {
        const r = await ctx.api.transcribe(target.current, take.wav);
        return !r.simulated && r.text === '' ? { problem: 'input.noSpeech' } : { ok: r };
      } catch (e) {
        return { problem: lineProblem(e) };
      }
    },
    onSent(r) {
      setSimulated(r.simulated);
      if (r.text) onHeard(target.current, r.text.slice(0, AttemptApi.TEXT_MAX.note));
    },
  });
  if (!recorder) return null;
  const recording = rec.phase === 'recording';
  const text = () => {
    if (recording) return tx(texts, 'input.secStop', { sec: rec.sec });
    if (rec.phase === 'sending') return tx(texts, 'input.converting');
    if (rec.problem) return tx(texts, rec.problem);
    return simulated ? tx(texts, 'input.simHint') : null;
  };
  return {
    line: rec.phase === 'idle' ? null : line,
    recording,
    text: text(),
    toggle(i) {
      if (recording) return rec.stop();
      target.current = i;
      setLine(i);
      rec.start();
    },
  };
}
