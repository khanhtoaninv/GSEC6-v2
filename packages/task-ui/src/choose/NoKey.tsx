// Chọn không khóa (Think & Act, 60186; Spec 8.1): chọn một ý hoặc viết ý khác, Save → Saved!.
import type { Finish } from '@gsec/content';
import { Card, OptionGrid, StatusLine, SubmitButton } from '@gsec/ui';
import { useState } from 'react';
import { FinishCard } from '../common/FinishCard';
import { tx } from '../common/text';
import type { TaskProps } from '../types';

type NoKeyTask = Extract<TaskProps['task'], { form: 'choose.noKey' }>;
const OTHER = '__other__';

export function ChooseNoKey({ task, ctx }: TaskProps<NoKeyTask>) {
  const { texts } = ctx;
  const [choice, setChoice] = useState<string | null>(null);
  const [other, setOther] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finish, setFinish] = useState<Finish | null>(null);
  const options = [
    ...task.body.options.map((o) => ({ value: o, label: o, selected: choice === o })),
    ...(task.body.allowOther ? [{ value: OTHER, label: tx(texts, 'noKey.other'), selected: choice === OTHER }] : []),
  ];
  const ready = choice !== null && (choice !== OTHER || other.trim().length > 0);
  const save = async () => {
    ctx.onActivity?.();
    if (!ready) return;
    setBusy(true);
    setError(null);
    try {
      const f = choice === OTHER ? await ctx.api.save(OTHER, other.trim()) : await ctx.api.save(choice);
      setFinish(f);
      ctx.onDone(f);
    } catch {
      setError(tx(texts, 'noKey.saveFail'));
    } finally {
      setBusy(false);
    }
  };
  if (finish) return <FinishCard code={task.code} finish={finish} texts={texts} onReset={ctx.onReset} />;
  return (
    <Card title={tx(texts, 'noKey.title')} aside={tx(texts, 'noKey.sub')} data-testid="work-card">
      <OptionGrid
        label={tx(texts, 'noKey.title')}
        options={options}
        columns={1}
        onPick={(v) => {
          ctx.onActivity?.();
          setChoice(v);
        }}
      />
      {choice === OTHER && (
        <input
          className="t-input"
          value={other}
          maxLength={200}
          placeholder={tx(texts, 'noKey.placeholder')}
          aria-label={tx(texts, 'noKey.placeholder')}
          onChange={(e) => setOther(e.target.value)}
        />
      )}
      <SubmitButton label={tx(texts, 'noKey.save')} nudge={null} busy={busy} disabled={!ready} onClick={() => void save()}>
        <StatusLine kind={error ? 'no' : 'none'} text={error ?? undefined} />
      </SubmitButton>
    </Card>
  );
}
