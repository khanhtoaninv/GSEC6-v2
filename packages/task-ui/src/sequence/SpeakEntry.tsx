// Cách nhập Speak (Spec 6.2, 11.1): chạm mic → đếm giây → chạm dừng → Converting… → ô You said sửa được.
// Câu chưa đạt vẫn ở trong ô để sửa hoặc thu lại. Lỗi micro hay dịch vụ báo ngay dưới nút mic, không tính là một lần làm.
import { AttemptApi } from '@gsec/content';
import { RecordButton, RecorderError, ReplayButton, SaidBox, type Clock, type Recorder } from '@gsec/ui';
import { useEffect, useState } from 'react';
import { tx, type Texts } from '../common/text';
import type { TaskApi } from '../types';

export const MAX_CHARS = 300;
const { minMs, maxMs } = AttemptApi.RECORDING;

type Phase = 'idle' | 'starting' | 'recording' | 'converting' | 'said';
interface Heard {
  /** Bản thu để nghe lại; bộ ghi âm giả lập không có. */
  wav: Blob | null;
  simulated: boolean;
}

/** Khóa chữ báo lỗi khi gửi bản ghi, theo mã lỗi của API. */
function sendError(e: unknown): string {
  const code = (e as { code?: unknown } | null)?.code;
  if (code === 'rate_limited') return 'input.limit';
  return code === 'service_down' ? 'input.sttDown' : 'input.sendFail';
}

type Result = { text: string; heard: Heard } | { problem: string };

/** Dừng thu rồi chuyển thành chữ; mọi lỗi thành câu báo. */
async function convert(recorder: Recorder, transcribe: TaskApi['transcribe'], unit: number): Promise<Result> {
  try {
    const take = await recorder.stop();
    if (!take) return { text: '', heard: { wav: null, simulated: true } };
    if (take.durationMs < minMs) return { problem: 'input.noSpeech' };
    const r = await transcribe(unit, take.wav);
    if (!r.simulated && r.text === '') return { problem: 'input.noSpeech' };
    return { text: r.text, heard: { wav: take.wav, simulated: r.simulated } };
  } catch (e) {
    return { problem: e instanceof RecorderError ? 'rec.fail' : sendError(e) };
  }
}

export function SpeakEntry({
  unit,
  recorder,
  transcribe,
  clock,
  active,
  busy,
  texts,
  onActivity,
  onSubmit,
}: {
  unit: number;
  recorder: Recorder;
  transcribe: TaskApi['transcribe'];
  clock: Clock;
  active: boolean;
  busy: boolean;
  texts: Texts;
  onActivity?: (() => void) | undefined;
  onSubmit: (said: string) => void;
}) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [sec, setSec] = useState(0);
  const [said, setSaid] = useState('');
  const [heard, setHeard] = useState<Heard | null>(null);
  /** Khóa chữ của lỗi gần nhất; xóa khi thu lại. */
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (phase !== 'recording') return;
    const from = clock.now();
    return clock.every(250, () => setSec(Math.floor((clock.now() - from) / 1000)));
  }, [phase, clock]);

  useEffect(() => {
    if (phase !== 'converting') return;
    let live = true;
    void convert(recorder, transcribe, unit).then((r) => {
      if (!live) return;
      if ('problem' in r) {
        setProblem(r.problem);
        setPhase('idle');
        return;
      }
      setSaid(r.text);
      setHeard(r.heard);
      setPhase('said');
    });
    return () => {
      live = false;
    };
  }, [phase, recorder, transcribe, unit]);

  // Đổi cách nhập, xem lại câu khác hoặc rời bài: bỏ lần thu dở và tắt micro, chữ You said đã có thì giữ.
  useEffect(() => {
    if (!active) return;
    return () => {
      recorder.cancel();
      setPhase((p) => (p === 'said' ? p : 'idle'));
    };
  }, [active, recorder]);

  const record = () => {
    onActivity?.();
    setSec(0);
    setProblem(null);
    const started = recorder.start({
      maxMs,
      onEnd: (why) => {
        if (why === 'limit') return setPhase('converting');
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

  if (phase === 'said') {
    return (
      <SaidBox
        labels={{ said: tx(texts, 'input.youSaid'), hint: tx(texts, heard?.simulated ? 'input.simHint' : 'input.fixHint'), again: 'Again', confirm: tx(texts, 'input.confirm') }}
        value={said}
        maxLength={MAX_CHARS}
        busy={busy}
        replay={heard?.wav && <ReplayButton wav={heard.wav} labels={{ play: 'Play my recording', stop: 'Stop playing' }} paused={!active} disabled={busy} />}
        onChange={(v) => {
          if (!busy) setSaid(v);
        }}
        onAgain={record}
        onConfirm={() => onSubmit(said.trim())}
      />
    );
  }
  const recording = phase === 'recording';
  const idleText = problem ?? 'input.tapRecord';
  return (
    <RecordButton
      recording={recording}
      label={recording ? 'Stop' : 'Record'}
      text={recording ? tx(texts, 'input.secStop', { sec }) : tx(texts, phase === 'converting' ? 'input.converting' : idleText)}
      disabled={phase === 'converting' || phase === 'starting'}
      onClick={() => {
        if (!recording) return record();
        onActivity?.();
        setPhase('converting');
      }}
    />
  );
}
