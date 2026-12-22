// Một lần thu bằng micro (Spec 11.1): chạm bắt đầu → đếm giây → chạm dừng → gửi đi. Mọi lỗi thành khóa chữ để báo dưới nút mic.
import { AttemptApi } from '@gsec/content';
import { RecorderError, type Clock, type Recorder, type Take } from '@gsec/ui';
import { useEffect, useRef, useState } from 'react';

export type RecordPhase = 'idle' | 'starting' | 'recording' | 'sending';

export interface RecordingOptions<T> {
  recorder: Recorder;
  clock: Clock;
  maxMs: number;
  /** Đang hiện trên màn hình; tắt đi thì bỏ lần thu dở và tắt micro. */
  active: boolean;
  /** Khóa chữ khi không nghe thấy tiếng. */
  noSpeech: string;
  onStart?: () => void;
  /** Gửi bản thu (bộ ghi âm giả lập trả null); lỗi thì trả khóa chữ cần báo. */
  send(take: Take | null): Promise<{ ok: T } | { problem: string }>;
  /** Kết quả, bỏ qua nếu học sinh đã chuyển đi chỗ khác trong lúc chờ. */
  onSent(result: T): void;
}

export function useRecording<T>(o: RecordingOptions<T>) {
  const { recorder, clock, active } = o;
  const [phase, setPhase] = useState<RecordPhase>('idle');
  const [sec, setSec] = useState(0);
  /** Khóa chữ của lỗi gần nhất; xóa khi thu lại. */
  const [problem, setProblem] = useState<string | null>(null);
  const latest = useRef(o);
  latest.current = o;

  useEffect(() => {
    if (phase !== 'recording') return;
    const from = clock.now();
    return clock.every(250, () => setSec(Math.floor((clock.now() - from) / 1000)));
  }, [phase, clock]);

  useEffect(() => {
    if (phase !== 'sending') return;
    let live = true;
    const run = async (): Promise<{ ok: T } | { problem: string }> => {
      let take: Take | null;
      try {
        take = await recorder.stop();
      } catch {
        return { problem: 'rec.fail' };
      }
      if (!live) return { problem: 'rec.stopped' };
      if (take && take.durationMs < AttemptApi.RECORDING.minMs) return { problem: latest.current.noSpeech };
      return latest.current.send(take);
    };
    void run().then((r) => {
      if (!live) return;
      setPhase('idle');
      if ('ok' in r) latest.current.onSent(r.ok);
      else setProblem(r.problem);
    });
    return () => {
      live = false;
    };
  }, [phase, recorder]);

  useEffect(() => {
    if (!active) return;
    return () => {
      recorder.cancel();
      setPhase('idle');
    };
  }, [active, recorder]);

  const start = () => {
    o.onStart?.();
    setSec(0);
    setProblem(null);
    const started = recorder.start({
      maxMs: o.maxMs,
      onEnd: (why) => {
        if (why === 'limit') return setPhase('sending');
        setProblem('rec.stopped');
        setPhase('idle');
      },
    });
    if (!started) return setPhase('recording');
    setPhase('starting');
    started.then(
      () => setPhase((p) => (p === 'starting' ? 'recording' : p)),
      (e: unknown) => {
        const kind = e instanceof RecorderError ? e.kind : 'fail';
        if (kind === 'cancelled') return;
        setProblem(`rec.${kind}`);
        setPhase('idle');
      },
    );
  };
  return { phase, sec, problem, start, stop: () => setPhase('sending') };
}

/** Lỗi micro khiến học sinh không thu được lúc này; "không nghe thấy", "bị ngắt" thì chỉ cần thu lại. */
export const MIC_STUCK: readonly string[] = ['rec.noBrowser', 'rec.blocked', 'rec.noMic', 'rec.busy', 'rec.fail'];

/** Khóa chữ khi AI không xét được bài; lỗi khác (mạng, trùng yêu cầu) thì null. */
export function aiProblem(e: unknown): 'open.aiLimit' | 'open.aiDown' | null {
  const code = codeOf(e);
  if (code === 'rate_limited') return 'open.aiLimit';
  return code === 'service_down' ? 'open.aiDown' : null;
}

/** Mã lỗi của API trong một lỗi bất kỳ. */
export const codeOf = (e: unknown) => (e as { code?: unknown } | null)?.code;
