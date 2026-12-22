// Vùng đọc của bài Nói theo mẫu (Spec 8.4): mic 64px, điểm trần bên trái, nghe lại bên phải. Không có bước You said.
// Điểm và bản thu ở lại tới khi học sinh thu lần mới. Không chấm được thì cho Move on ngay (Q4 của GĐ3).
import { AttemptApi, type ReadResponse } from '@gsec/content';
import { RecordButton, ReplayButton, Score, silentTake, type Clock, type Recorder } from '@gsec/ui';
import { useState } from 'react';
import { ExitButton } from '../common/ExitButton';
import { tx, type Texts } from '../common/text';
import { codeOf, useRecording } from '../common/useRecording';

interface Reading {
  score: number;
  ok: boolean;
  wav: Blob;
}

/** Lỗi khiến học sinh không thể đọc tiếp lúc này; còn "không nghe thấy", "bị ngắt" thì chỉ cần đọc lại. */
const STUCK = new Set(['rec.noBrowser', 'rec.blocked', 'rec.noMic', 'rec.busy', 'rec.fail', 'repeat.scoreDown', 'repeat.limit']);

function sendError(e: unknown): string {
  const code = codeOf(e);
  if (code === 'rate_limited') return 'repeat.limit';
  return code === 'service_down' ? 'repeat.scoreDown' : 'common.sendFailConn';
}

export function ReadEntry({
  recorder,
  clock,
  active,
  busy,
  exit,
  texts,
  onRecord,
  read,
  onMoveOn,
}: {
  recorder: Recorder;
  clock: Clock;
  active: boolean;
  busy: boolean;
  /** Máy chủ cho phép Move on (từ lần chưa đạt thứ ba). */
  exit: boolean;
  texts: Texts;
  /** Bắt đầu hoặc dừng thu. */
  onRecord: () => void;
  read: (wav: Blob) => Promise<ReadResponse>;
  onMoveOn: (unchecked: boolean) => void;
}) {
  const [last, setLast] = useState<Reading | null>(null);
  const rec = useRecording<null>({
    recorder,
    clock,
    maxMs: AttemptApi.RECORDING.readMaxMs,
    active,
    noSpeech: 'repeat.noSpeech',
    onStart: () => {
      onRecord();
      setLast(null);
    },
    send: async (take) => {
      const { wav } = take ?? silentTake();
      try {
        const r = await read(wav);
        // Giữ điểm kể cả khi học sinh đang xem lại đơn vị khác: máy chủ đã tính lần đọc này.
        setLast({ score: r.score, ok: r.ok, wav });
        return { ok: null };
      } catch (e) {
        return { problem: sendError(e) };
      }
    },
    onSent: () => undefined,
  });
  const recording = rec.phase === 'recording';
  const idleText = rec.problem ?? 'repeat.tapMic';
  const stuck = rec.problem !== null && STUCK.has(rec.problem);
  return (
    <>
      <RecordButton
        recording={recording}
        label={recording ? 'Stop' : 'Record'}
        text={recording ? tx(texts, 'repeat.secStop', { sec: rec.sec }) : tx(texts, rec.phase === 'sending' ? 'repeat.scoring' : idleText)}
        disabled={busy || rec.phase === 'sending' || rec.phase === 'starting'}
        left={last && <Score value={last.score} ok={last.ok} label={tx(texts, 'repeat.score', { score: last.score })} />}
        right={last && <ReplayButton tier="secondary" wav={last.wav} labels={{ play: 'Play my recording', stop: 'Stop playing' }} paused={!active || recording} />}
        onClick={() => {
          if (!recording) return rec.start();
          onRecord();
          rec.stop();
        }}
      />
      {(exit || stuck) && rec.phase === 'idle' && <ExitButton label={tx(texts, 'repeat.moveOn')} busy={busy} onClick={() => onMoveOn(!exit)} />}
    </>
  );
}
