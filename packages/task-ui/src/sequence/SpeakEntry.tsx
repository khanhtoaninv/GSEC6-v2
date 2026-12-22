// Cách nhập Speak (Spec 6.2, 11.1): chạm mic → đếm giây → chạm dừng → Converting… → ô You said sửa được.
// Câu chưa đạt vẫn ở trong ô để sửa hoặc thu lại. Lỗi micro hay dịch vụ báo ngay dưới nút mic, không tính là một lần làm.
import { AttemptApi } from '@gsec/content';
import { RecordButton, ReplayButton, SaidBox, type Clock, type Recorder, type Take } from '@gsec/ui';
import { useState, type ReactNode } from 'react';
import { tx, type Texts } from '../common/text';
import { codeOf, useRecording } from '../common/useRecording';
import type { TaskApi } from '../types';

/** Ô nhiều dòng của đoạn văn và bài nói. */
export interface AreaOptions {
  maxChars: number;
  /** Dòng đếm từ dưới ô, chỉ nhắc. */
  count?: ((text: string) => string) | undefined;
}
export const MAX_CHARS = AttemptApi.TEXT_MAX.line;

interface Heard {
  text: string;
  /** Bản thu để nghe lại; bộ ghi âm giả lập không có. */
  wav: Blob | null;
  simulated: boolean;
}

/** Khóa chữ báo lỗi khi gửi bản ghi, theo mã lỗi của API. */
function sendError(e: unknown): string {
  const code = codeOf(e);
  if (code === 'rate_limited') return 'input.limit';
  return code === 'service_down' ? 'input.sttDown' : 'input.sendFail';
}

/** Chuyển bản thu thành chữ; mọi lỗi thành câu báo. */
async function convert(transcribe: TaskApi['transcribe'], unit: number, take: Take | null): Promise<{ ok: Heard } | { problem: string }> {
  if (!take) return { ok: { text: '', wav: null, simulated: true } };
  try {
    const r = await transcribe(unit, take.wav);
    if (!r.simulated && r.text === '') return { problem: 'input.noSpeech' };
    return { ok: { text: r.text, wav: take.wav, simulated: r.simulated } };
  } catch (e) {
    return { problem: sendError(e) };
  }
}

export function SpeakEntry({
  unit,
  recorder,
  transcribe,
  clock,
  active,
  busy,
  area,
  texts,
  fallback,
  onRecord,
  onSubmit,
}: {
  unit: number;
  recorder: Recorder;
  transcribe: TaskApi['transcribe'];
  clock: Clock;
  active: boolean;
  busy: boolean;
  area?: AreaOptions | undefined;
  texts: Texts;
  /** Phần hiện thêm dưới nút mic khi có lỗi (khóa chữ của lỗi). */
  fallback?: ((problem: string) => ReactNode) | undefined;
  /** Bắt đầu hoặc dừng thu. */
  onRecord?: (() => void) | undefined;
  onSubmit: (said: string) => void;
}) {
  const [heard, setHeard] = useState<Heard | null>(null);
  const rec = useRecording<Heard>({
    recorder,
    clock,
    maxMs: AttemptApi.RECORDING.maxMs,
    active,
    noSpeech: 'input.noSpeech',
    onStart: () => {
      onRecord?.();
      setHeard(null);
    },
    send: (take) => convert(transcribe, unit, take),
    onSent: setHeard,
  });

  if (heard) {
    return (
      <SaidBox
        labels={{ said: tx(texts, 'input.youSaid'), hint: tx(texts, heard.simulated ? 'input.simHint' : 'input.fixHint'), again: 'Again', confirm: tx(texts, 'input.confirm') }}
        value={heard.text}
        maxLength={area?.maxChars ?? MAX_CHARS}
        area={area && { count: area.count?.(heard.text) }}
        busy={busy}
        replay={heard.wav && <ReplayButton wav={heard.wav} labels={{ play: 'Play my recording', stop: 'Stop playing' }} paused={!active} disabled={busy} />}
        onChange={(text) => {
          if (!busy) setHeard({ ...heard, text });
        }}
        onAgain={rec.start}
        onConfirm={() => onSubmit(heard.text.trim())}
      />
    );
  }
  const recording = rec.phase === 'recording';
  const idleText = rec.problem ?? 'input.tapRecord';
  const button = (
    <RecordButton
      recording={recording}
      label={recording ? 'Stop' : 'Record'}
      text={recording ? tx(texts, 'input.secStop', { sec: rec.sec }) : tx(texts, rec.phase === 'sending' ? 'input.converting' : idleText)}
      disabled={rec.phase === 'sending' || rec.phase === 'starting'}
      onClick={() => {
        if (!recording) return rec.start();
        onRecord?.();
        rec.stop();
      }}
    />
  );
  return (
    <>
      {button}
      {rec.problem && fallback?.(rec.problem)}
    </>
  );
}
