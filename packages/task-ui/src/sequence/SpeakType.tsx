// Vùng nhập Speak/Type của khuôn Từng đơn vị (Spec 6.2): gõ rồi Submit, hoặc ghi âm → You said → That's right.
// Chỉ gửi chấm khi học sinh bấm Submit hoặc That's right; đổi cách nhập không mất chữ của cách kia.
import { ModeSwitch, RecordButton, SaidBox, SubmitButton, TextField, realClock, useNudge, type Clock, type EntryMode, type Recorder } from '@gsec/ui';
import { useEffect, useState } from 'react';
import { tx, type Texts } from '../common/text';

const MAX_CHARS = 300;

export function SpeakType({
  unit,
  label,
  modes,
  mode,
  onMode,
  recorder,
  clock = realClock,
  busy,
  paused,
  fixing,
  nudgeMs,
  texts,
  onActivity,
  onSubmit,
}: {
  /** Đơn vị đang làm; đổi thì xóa vùng nhập (giữ nguyên ô chữ để bàn phím điện thoại không đóng). */
  unit: number;
  /** Tên ô chữ cho trình đọc màn hình, ví dụ "Sentence 2". */
  label: string;
  modes: EntryMode[];
  mode: EntryMode;
  onMode: (m: EntryMode) => void;
  recorder: Recorder | undefined;
  clock?: Clock | undefined;
  busy: boolean;
  /** Đang xem lại câu khác: dừng lần thu dở. */
  paused: boolean;
  /** Đang ở bước sửa: chỉ còn vùng nhập, bỏ dòng hướng dẫn (Spec 8.2, `bare`). */
  fixing: boolean;
  nudgeMs: number;
  texts: Texts;
  onActivity?: (() => void) | undefined;
  onSubmit: (answer: string, mode: EntryMode) => void;
}) {
  const [typed, setTyped] = useState('');
  const [seen, setSeen] = useState(unit);
  const { text: nudge, nudge: showNudge, clear } = useNudge(nudgeMs);
  if (seen !== unit) {
    setSeen(unit);
    setTyped('');
  }
  const submit = () => {
    onActivity?.();
    if (busy) return;
    if (typed.trim()) onSubmit(typed.trim(), 'type');
    else showNudge(tx(texts, 'seq.placeholder'));
  };
  return (
    <>
      {modes.length > 1 && (
        <ModeSwitch
          mode={mode}
          labels={{ speak: tx(texts, 'input.speak'), type: tx(texts, 'input.type') }}
          disabled={busy}
          onChange={(m) => {
            onActivity?.();
            clear();
            onMode(m);
          }}
        />
      )}
      {!fixing && <p className="g-help">{tx(texts, mode === 'speak' ? 'seq.helpSpeak' : 'seq.helpType')}</p>}
      {recorder && (
        <div hidden={mode !== 'speak'}>
          <SpeakEntry
            key={unit}
            recorder={recorder}
            clock={clock}
            active={mode === 'speak' && !paused}
            busy={busy}
            texts={texts}
            onActivity={onActivity}
            onSubmit={(said) => onSubmit(said, 'speak')}
          />
        </div>
      )}
      {mode === 'type' && (
        <div className="t-entry">
          <TextField
            label={label}
            placeholder={tx(texts, 'seq.placeholder')}
            value={typed}
            maxLength={MAX_CHARS}
            enterKeyHint="send"
            missing={nudge !== null}
            onChange={(v) => {
              if (busy) return;
              clear();
              setTyped(v);
            }}
            onEnter={submit}
          />
          <SubmitButton label={tx(texts, 'common.submit')} nudge={nudge} busy={busy} onClick={submit} />
        </div>
      )}
    </>
  );
}

type Phase = 'idle' | 'recording' | 'converting' | 'said';

/** Chạm mic → đếm giây → chạm dừng → Converting… → ô You said sửa được. Câu chưa đạt vẫn ở trong ô để sửa hoặc thu lại. */
function SpeakEntry({
  recorder,
  clock,
  active,
  busy,
  texts,
  onActivity,
  onSubmit,
}: {
  recorder: Recorder;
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

  useEffect(() => {
    if (phase !== 'recording') return;
    const from = clock.now();
    return clock.every(250, () => setSec(Math.floor((clock.now() - from) / 1000)));
  }, [phase, clock]);

  useEffect(() => {
    if (phase !== 'converting') return;
    let live = true;
    void recorder.stop().then((text) => {
      if (!live) return;
      setSaid(text);
      setPhase('said');
    });
    return () => {
      live = false;
    };
  }, [phase, recorder]);

  // Đổi cách nhập, xem lại câu khác hoặc rời bài: bỏ lần thu dở, chữ You said đã có thì giữ.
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
    recorder.start();
    setPhase('recording');
  };

  if (phase === 'said') {
    return (
      <SaidBox
        labels={{ said: tx(texts, 'input.youSaid'), hint: tx(texts, recorder.simulated ? 'input.simHint' : 'input.fixHint'), again: 'Again', confirm: tx(texts, 'input.confirm') }}
        value={said}
        maxLength={MAX_CHARS}
        busy={busy}
        onChange={(v) => {
          if (!busy) setSaid(v);
        }}
        onAgain={record}
        onConfirm={() => onSubmit(said.trim())}
      />
    );
  }
  const recording = phase === 'recording';
  return (
    <RecordButton
      recording={recording}
      label={recording ? 'Stop' : 'Record'}
      text={recording ? tx(texts, 'input.secStop', { sec }) : tx(texts, phase === 'converting' ? 'input.converting' : 'input.tapRecord')}
      disabled={phase === 'converting'}
      onClick={() => {
        if (!recording) return record();
        onActivity?.();
        setPhase('converting');
      }}
    />
  );
}
