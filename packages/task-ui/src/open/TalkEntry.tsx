// Vùng nhập của Study with AI (Spec 8.5): ghi âm → You said → That's right. Micro hoặc dịch vụ giọng nói không dùng được
// thì hiện thêm ô gõ thay thế (Q4 của GĐ3); gõ thì phần phát âm ghi "Not checked".
import { AttemptApi } from '@gsec/content';
import { SubmitButton, TextArea, realClock, useNudge } from '@gsec/ui';
import { useState } from 'react';
import { numParam, tx } from '../common/text';
import { MIC_STUCK } from '../common/useRecording';
import { SpeakEntry } from '../sequence/SpeakEntry';
import type { TaskCtx } from '../types';
import type { EntryProps } from './RubricSequence';

const STUCK = new Set([...MIC_STUCK, 'input.sttDown', 'input.limit', 'input.sendFail']);
const area = { maxChars: AttemptApi.TEXT_MAX.long };

export function TalkEntry({ unit, busy, paused, label, ctx, onSubmit }: Pick<EntryProps, 'unit' | 'busy' | 'paused' | 'onSubmit'> & { label: string; ctx: TaskCtx }) {
  const { texts, recorder } = ctx;
  const [typed, setTyped] = useState('');
  const { text: nudge, nudge: remind, clear } = useNudge(numParam(ctx.params, 'nudgeMs', 2600));
  const submit = () => {
    ctx.onActivity?.();
    if (busy) return;
    if (typed.trim()) onSubmit(typed.trim(), 'type');
    else remind(tx(texts, 'talk.placeholder'));
  };
  const typeBox = (
    <div className="t-entry">
      {recorder && <p className="g-help">{tx(texts, 'talk.typeIt')}</p>}
      <TextArea
        label={label}
        placeholder={tx(texts, 'talk.placeholder')}
        value={typed}
        maxLength={area.maxChars}
        missing={nudge !== null}
        onChange={(v) => {
          if (busy) return;
          clear();
          setTyped(v);
        }}
      />
      <SubmitButton label={tx(texts, 'common.submit')} nudge={nudge} busy={busy} onClick={submit} />
    </div>
  );
  if (!recorder) return typeBox;
  return (
    <SpeakEntry
      unit={unit}
      recorder={recorder}
      transcribe={ctx.api.transcribe}
      clock={ctx.clock ?? realClock}
      active={!paused}
      busy={busy}
      area={area}
      texts={texts}
      fallback={(problem) => STUCK.has(problem) && typeBox}
      onRecord={() => {
        ctx.onActivity?.();
        ctx.voice?.stop();
      }}
      onSubmit={(said) => onSubmit(said, 'speak')}
    />
  );
}
