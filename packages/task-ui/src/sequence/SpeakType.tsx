// Vùng nhập Speak/Type của khuôn Từng đơn vị (Spec 6.2): gõ rồi Submit, hoặc ghi âm → You said → That's right.
// Chỉ gửi chấm khi học sinh bấm Submit hoặc That's right; đổi cách nhập không mất chữ của cách kia.
import { ModeSwitch, SubmitButton, TextField, realClock, useNudge, type Clock, type EntryMode, type Recorder } from '@gsec/ui';
import { useState } from 'react';
import { tx, type Texts } from '../common/text';
import type { TaskApi } from '../types';
import { MAX_CHARS, SpeakEntry } from './SpeakEntry';

export function SpeakType({
  unit,
  label,
  modes,
  mode,
  onMode,
  recorder,
  transcribe,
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
  transcribe: TaskApi['transcribe'];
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
            unit={unit}
            recorder={recorder}
            transcribe={transcribe}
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
