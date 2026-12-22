// Trả lời ngắn · điền chỗ trống (Spec 8.3; 60131): ô gõ ngắn 1–2 chỗ mỗi câu; sửa bằng gõ + Submit.
import { Bubble, Card, ResultStrip, StatusLine, SubmitButton, TextField } from '@gsec/ui';
import { useRef, useState } from 'react';
import { firstTryCells, repairCells } from '../batch/cells';
import { FirstTryFrame, RepairCard } from '../batch/Frames';
import { useBatch } from '../batch/useBatch';
import { FinishCard } from '../common/FinishCard';
import { tx, type Texts } from '../common/text';
import type { TaskProps } from '../types';

type BlanksTask = Extract<TaskProps['task'], { form: 'short.blanks' }>;

/** Các ô của một câu; hai chỗ trống trở lên thì chữ mờ ghi "blank 1", "blank 2". */
function BlankRow({
  n,
  values,
  remind,
  texts,
  onChange,
  onEnter,
}: {
  n: number;
  values: string[];
  /** Đang nhắc: viền cam các ô còn trống. */
  remind: boolean;
  texts: Texts;
  onChange: (k: number, v: string) => void;
  onEnter: (input: HTMLInputElement | null) => void;
}) {
  const many = values.length > 1;
  const inputs = useRef<(HTMLDivElement | null)[]>([]);
  return (
    <>
      {values.map((v, k) => {
        const blank = tx(texts, 'blanks.blank', { k: k + 1 });
        return (
          <div key={k} className="t-blank" ref={(el) => void (inputs.current[k] = el)}>
            <TextField
              label={many ? `${tx(texts, 'common.item', { n })}, ${blank}` : tx(texts, 'common.item', { n })}
              placeholder={many ? blank : tx(texts, 'blanks.answer')}
              value={v}
              maxLength={60}
              enterKeyHint="next"
              missing={remind && v.trim() === ''}
              onChange={(x) => onChange(k, x)}
              onEnter={() => onEnter(inputs.current[k]?.querySelector('input') ?? null)}
            />
          </div>
        );
      })}
    </>
  );
}

/** Enter: sang ô chữ kế tiếp trong card; ở ô cuối thì chỉ đóng bàn phím (học sinh tự bấm Submit). */
function focusNext(input: HTMLInputElement | null) {
  const all = [...(input?.closest('.g-card')?.querySelectorAll('input') ?? [])];
  const next = input ? all[all.indexOf(input) + 1] : undefined;
  if (next) next.focus();
  else input?.blur();
}

const full = (a: string[]) => a.every((x) => x.trim() !== '');
const clean = (a: string[]) => a.map((x) => x.trim());
const put = (a: string[], k: number, v: string) => a.map((x, i) => (i === k ? v : x));

export function BlanksBatch({ task, ctx }: TaskProps<BlanksTask>) {
  const { texts } = ctx;
  const [answers, setAnswers] = useState<string[][]>(() => task.body.items.map((it) => Array<string>(it.blanks).fill('')));
  const b = useBatch(ctx, { coachFix: tx(texts, 'common.coachFix') });
  const { results, step } = b;

  const submit = () => {
    if (answers.every(full)) void b.submit(answers.map(clean));
    else b.remind(tx(texts, 'blanks.nudge'));
  };

  return (
    <div className="t-stack" data-form={task.form}>
      {!results && (
        <Card title={tx(texts, 'common.yourAnswers')} aside={tx(texts, 'common.items', { n: answers.length })} data-testid="work-card">
          <ol className="t-rows">
            {answers.map((a, i) => (
              <li key={i} className="t-row">
                <span className="t-row__n">{i + 1}</span>
                <BlankRow
                  n={i + 1}
                  values={a}
                  remind={b.nudge !== null}
                  texts={texts}
                  onChange={(k, v) => setAnswers((all) => all.map((x, j) => (j === i ? put(x, k, v) : x)))}
                  onEnter={focusNext}
                />
              </li>
            ))}
          </ol>
          <StatusLine kind={b.error ? 'no' : 'none'} text={b.error ?? undefined} />
          <SubmitButton label={tx(texts, 'common.submit')} nudge={b.nudge} busy={b.busy} onClick={submit} />
        </Card>
      )}
      {results && (
        <FirstTryFrame results={results} texts={texts} scoreKey="blanks.score">
          <ResultStrip cells={firstTryCells(results)} columns={2} />
        </FirstTryFrame>
      )}
      {b.coach && <Bubble who="coach" text={b.coach} />}
      {results && step && (
        <RepairCard step={step} where={tx(texts, 'common.item', { n: step.n })} cue={tx(texts, 'blanks.cue', { n: step.n })} status={b.status} busy={b.busy} texts={texts}>
          {step.tryNo >= 4 && (
            <div className="t-book">
              <p>{tx(texts, 'common.book')}</p>
              <p className="g-vi">{tx(texts, 'common.bookVi')}</p>
            </div>
          )}
          <ResultStrip cells={repairCells(results, b.fixed, step)} columns={2} small />
          <RepairEntry
            key={step.item}
            n={step.n}
            blanks={task.body.items[step.item]?.blanks ?? 1}
            nudge={b.nudge}
            busy={b.busy}
            texts={texts}
            onEmpty={() => b.remind(tx(texts, 'blanks.nudge'))}
            onSubmit={(a) => void b.repair(a, a.join(' … '))}
          />
        </RepairCard>
      )}
      {b.finish && <FinishCard code={task.code} finish={b.finish} texts={texts} onReset={ctx.onReset} />}
    </div>
  );
}

/** Vùng nhập ở bước sửa: giữ chữ vừa gõ khi còn sai để học sinh sửa tiếp. */
function RepairEntry({ n, blanks, nudge, busy, texts, onEmpty, onSubmit }: { n: number; blanks: number; nudge: string | null; busy: boolean; texts: Texts; onEmpty: () => void; onSubmit: (a: string[]) => void }) {
  const [values, setValues] = useState<string[]>(() => Array<string>(blanks).fill(''));
  return (
    <>
      <div className="t-row t-row--fix">
        <span className="t-row__n">{n}</span>
        <BlankRow n={n} values={values} remind={nudge !== null} texts={texts} onChange={(k, v) => setValues((a) => put(a, k, v))} onEnter={focusNext} />
      </div>
      <SubmitButton label={tx(texts, 'common.submit')} nudge={nudge} busy={busy} onClick={() => (full(values) ? onSubmit(clean(values)) : onEmpty())} />
    </>
  );
}
