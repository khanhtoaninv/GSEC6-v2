// Biểu mẫu thẻ (60154, 60175; Spec 8.5): mỗi dòng một ô kèm mic nhỏ, dòng lựa chọn là hàng nút, nộp một lần.
// AI có góp ý thì sửa từng dòng hoặc Keep it; chưa điền đủ thì nhắc trên nút Submit, card không đổi chiều cao.
import { AttemptApi, type ItemResult } from '@gsec/content';
import { Bubble, Card, MicButton, OptionGrid, StatusLine, SubmitButton, TextField } from '@gsec/ui';
import { useRef, useState } from 'react';
import { RepairCard } from '../batch/Frames';
import { useBatch } from '../batch/useBatch';
import { ExitButton } from '../common/ExitButton';
import { focusNext } from '../common/focusNext';
import { FinishCard } from '../common/FinishCard';
import { tx, type Texts } from '../common/text';
import type { TaskCtx, TaskProps } from '../types';
import { useLineMic, type LineMic } from './useLineMic';

type FormTask = Extract<TaskProps['task'], { form: 'open.form' }>;
type Field = FormTask['body']['fields'][number];

/** Nhãn dòng và vùng nhập của nó. */
function LineInput({
  field,
  index,
  value,
  missing,
  busy,
  mic,
  onChange,
  onEnter,
}: {
  field: Field;
  index: number;
  value: string;
  /** Đang nhắc: viền cam dòng còn trống. */
  missing: boolean;
  busy: boolean;
  mic: LineMic | null;
  onChange: (v: string) => void;
  /** Bỏ trống thì Enter sang ô kế, ở ô cuối chỉ đóng bàn phím. */
  onEnter?: (() => void) | undefined;
}) {
  const row = useRef<HTMLDivElement>(null);
  const mine = mic?.line === index;
  return (
    <div className={missing ? 't-note-line t-note-line--missing' : 't-note-line'}>
      <span className="t-note-line__label" aria-hidden="true">
        {field.label}
      </span>
      {field.kind === 'choice' ? (
        <OptionGrid label={field.label} columns={1} options={(field.choices ?? []).map((c) => ({ value: c, label: c, selected: c === value }))} onPick={(v) => !busy && onChange(v)} />
      ) : (
        <div className="t-note-line__row" ref={row}>
          <TextField label={field.label} value={value} maxLength={AttemptApi.TEXT_MAX.note} enterKeyHint={onEnter ? 'send' : 'next'} missing={missing} onChange={(v) => !busy && onChange(v)} onEnter={onEnter ?? (() => focusNext(row.current?.querySelector('input') ?? null))} />
          {mic && <MicButton recording={mine && mic.recording} label={mine && mic.recording ? `Stop: ${field.label}` : `Record: ${field.label}`} disabled={busy || (mic.line !== null && !(mine && mic.recording))} onClick={() => mic.toggle(index)} />}
        </div>
      )}
    </div>
  );
}

/** Dòng báo của mic; giữ chỗ sẵn để card không nhảy. */
function MicLine({ mic }: { mic: LineMic | null }) {
  if (!mic) return null;
  return (
    <p className="t-micline" role={mic.recording ? 'timer' : 'status'}>
      {mic.text ?? '\u00a0'}
    </p>
  );
}

/** First try: từng dòng với ✓ xanh hoặc • cam (AI có góp ý). */
function FirstTry({ fields, results, texts }: { fields: Field[]; results: ItemResult[]; texts: Texts }) {
  const bad = results.filter((r) => !r.ok).length;
  return (
    <Card title={tx(texts, 'common.firstTry')} aside={bad ? tx(texts, 'form.toCheck', { n: bad }) : tx(texts, 'form.looksGood')} data-testid="first-try-card">
      <ul className="t-notes">
        {results.map((r, i) => (
          <li key={r.n} className={r.ok ? 't-notes__ok' : 't-notes__bad'}>
            <span className="t-notes__label">{fields[i]?.label}</span>
            <span className="t-notes__text">{r.answer}</span>
            <span className="t-notes__mark" role="img" aria-label={r.ok ? 'good' : 'to check'}>
              {r.ok ? '✓' : '•'}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function FormBatch({ task, ctx }: TaskProps<FormTask>) {
  const { texts } = ctx;
  const { cardTitle, help, fields } = task.body;
  const [answers, setAnswers] = useState<string[]>(() => fields.map(() => ''));
  const b = useBatch(ctx, { coachFix: tx(texts, 'form.coachNote'), ai: { ok: 'form.good', no: 'form.bad', sendFail: 'form.sendFail' } });
  const { results, step } = b;
  const put = (i: number, v: string) => {
    b.clearNudge();
    setAnswers((a) => a.map((x, j) => (j === i ? v : x)));
  };
  const mic = useLineMic(ctx, results === null, put);
  const micBusy = mic?.line !== null && mic !== null;
  const submit = (unchecked: boolean) => {
    if (answers.every((a) => a.trim())) void b.submit(answers.map((a) => a.trim()), unchecked);
    else b.remind(tx(texts, 'form.nudge'));
  };

  return (
    <div className="t-stack" data-form={task.form}>
      {!results && (
        <Card title={cardTitle} aside={tx(texts, 'form.lines', { n: fields.length })} data-testid="work-card">
          <p className="g-help t-help-top">{help}</p>
          {fields.map((f, i) => (
            <LineInput key={i} field={f} index={i} value={answers[i] ?? ''} missing={b.nudge !== null && !answers[i]?.trim()} busy={b.busy} mic={mic} onChange={(v) => put(i, v)} />
          ))}
          <MicLine mic={mic} />
          {b.error && <StatusLine kind="no" text={b.error} />}
          {b.aiDown && <ExitButton label={tx(texts, 'form.unchecked')} busy={b.busy || micBusy} onClick={() => submit(true)} />}
          <SubmitButton label={tx(texts, 'common.submit')} nudge={b.nudge} busy={b.busy} disabled={micBusy} onClick={() => submit(false)} />
          {ctx.aiSimulated && <p className="t-small t-note">{tx(texts, 'form.aiSim')}</p>}
        </Card>
      )}
      {results && <FirstTry fields={fields} results={results} texts={texts} />}
      {b.coach && <Bubble who="coach" text={b.coach} />}
      {results && step && (
        <RepairCard step={step} where={tx(texts, 'common.item', { n: step.n })} cue={tx(texts, 'form.cue')} status={b.status} busy={b.busy} texts={texts}>
          <RepairLine
            key={step.item}
            field={fields[step.item] as Field}
            index={step.item}
            start={results[step.item]?.answer ?? ''}
            canRetry={step.canRetry ?? true}
            busy={b.busy}
            nudge={b.nudge}
            ctx={ctx}
            onEmpty={() => b.remind(tx(texts, 'form.nudge'))}
            onSubmit={(a) => void b.repair(a, a)}
            onKeep={() => void b.keep()}
          />
        </RepairCard>
      )}
      {b.finish && <FinishCard code={task.code} finish={b.finish} texts={texts} onReset={ctx.onReset} />}
    </div>
  );
}

/** Vùng sửa một dòng: chữ vừa nộp nằm sẵn trong ô; hết lần sửa thì chỉ còn Keep it. */
function RepairLine({
  field,
  index,
  start,
  canRetry,
  busy,
  nudge,
  ctx,
  onEmpty,
  onSubmit,
  onKeep,
}: {
  field: Field;
  index: number;
  start: string;
  canRetry: boolean;
  busy: boolean;
  nudge: string | null;
  ctx: TaskCtx;
  onEmpty: () => void;
  onSubmit: (a: string) => void;
  onKeep: () => void;
}) {
  const { texts } = ctx;
  const [value, setValue] = useState(start);
  const mic = useLineMic(ctx, canRetry, (_, text) => setValue(text));
  const micBusy = mic !== null && mic.line !== null;
  const submit = () => (value.trim() ? onSubmit(value.trim()) : onEmpty());
  return (
    <>
      {canRetry ? (
        <>
          <LineInput field={field} index={index} value={value} missing={nudge !== null && !value.trim()} busy={busy} mic={mic} onChange={setValue} onEnter={() => !micBusy && !busy && submit()} />
          <MicLine mic={mic} />
          <SubmitButton label={tx(texts, 'common.submit')} nudge={nudge} busy={busy} disabled={micBusy} onClick={submit} />
        </>
      ) : (
        <p className="t-note-line__label">
          {field.label}: <b>{value}</b>
        </p>
      )}
      <ExitButton label={tx(texts, 'form.keep')} busy={busy || micBusy} onClick={onKeep} />
    </>
  );
}
