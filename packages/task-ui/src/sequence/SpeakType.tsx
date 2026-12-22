// Vùng nhập Speak/Type của khuôn Từng đơn vị (Spec 6.2): gõ rồi Submit, hoặc ghi âm → You said → That's right.
// Chỉ gửi chấm khi học sinh bấm Submit hoặc That's right; đổi cách nhập không mất chữ của cách kia.
import { ModeSwitch, SubmitButton, TextArea, TextField, realClock, useNudge, type Clock, type EntryMode, type Recorder } from '@gsec/ui';
import { useState } from 'react';
import { tx, type Texts } from '../common/text';
import type { TaskApi } from '../types';
import { MAX_CHARS, SpeakEntry, type AreaOptions } from './SpeakEntry';

/** Khóa chữ riêng của dạng bài. */
export interface EntryTexts {
  /** Hướng dẫn theo cách nhập; bài có hướng dẫn riêng ở phần đề thì bỏ trống. */
  speak?: string;
  type?: string;
  placeholder: string;
}
export const SENTENCE_TEXTS: EntryTexts = { speak: 'seq.helpSpeak', type: 'seq.helpType', placeholder: 'seq.placeholder' };

export function SpeakType({
  unit,
  round = 0,
  keys = SENTENCE_TEXTS,
  area,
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
  onRecord,
  onSubmit,
}: {
  /** Đơn vị đang làm; đổi thì xóa vùng nhập (giữ nguyên ô chữ để bàn phím điện thoại không đóng). */
  unit: number;
  /** Lần làm của đơn vị; đổi thì vùng nhập trống lại (dạng có khối You said riêng). Bỏ trống thì câu chưa đạt ở lại trong ô. */
  round?: number;
  keys?: EntryTexts;
  /** Có thì ô chữ nhiều dòng (đoạn văn); Enter xuống dòng, không nộp. */
  area?: AreaOptions | undefined;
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
  /** Bắt đầu hoặc dừng thu (tắt giọng đọc câu hỏi). */
  onRecord?: (() => void) | undefined;
  onSubmit: (answer: string, mode: EntryMode) => void;
}) {
  const [typed, setTyped] = useState('');
  const turn = `${unit}-${round}`;
  const [seen, setSeen] = useState(turn);
  const { text: nudge, nudge: showNudge, clear } = useNudge(nudgeMs);
  if (seen !== turn) {
    setSeen(turn);
    setTyped('');
  }
  const help = keys[mode];
  const change = (v: string) => {
    if (busy) return;
    clear();
    setTyped(v);
  };
  const submit = () => {
    onActivity?.();
    if (busy) return;
    if (typed.trim()) onSubmit(typed.trim(), 'type');
    else showNudge(tx(texts, keys.placeholder));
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
      {!fixing && help && <p className="g-help">{tx(texts, help)}</p>}
      {recorder && (
        <div hidden={mode !== 'speak'}>
          <SpeakEntry
            key={turn}
            unit={unit}
            recorder={recorder}
            transcribe={transcribe}
            clock={clock}
            active={mode === 'speak' && !paused}
            busy={busy}
            area={area}
            texts={texts}
            onRecord={() => {
              onActivity?.();
              onRecord?.();
            }}
            onSubmit={(said) => onSubmit(said, 'speak')}
          />
        </div>
      )}
      {mode === 'type' && (
        <div className="t-entry">
          {area ? (
            <TextArea label={label} placeholder={tx(texts, keys.placeholder)} value={typed} maxLength={area.maxChars} count={area.count?.(typed)} missing={nudge !== null} onChange={change} />
          ) : (
            <TextField label={label} placeholder={tx(texts, keys.placeholder)} value={typed} maxLength={MAX_CHARS} enterKeyHint="send" missing={nudge !== null} onChange={change} onEnter={submit} />
          )}
          <SubmitButton label={tx(texts, 'common.submit')} nudge={nudge} busy={busy} onClick={submit} />
        </div>
      )}
    </>
  );
}
