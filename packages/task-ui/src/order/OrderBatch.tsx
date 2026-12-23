// Sắp xếp · theo nhãn (Spec 8.2; 60144, 60164): hàng ô vị trí + hàng nhãn đứng yên, nhiều dãy chung một Submit.
import { placesOf } from '@gsec/content';
import { Bubble, Card, OptionGrid, ResultStrip, StatusLine, SubmitButton, type StripCell } from '@gsec/ui';
import { useMemo, useState } from 'react';
import { firstTryCells, missingOf, repairCells, workCells } from '../batch/cells';
import { FirstTryFrame, RepairCard } from '../batch/Frames';
import { useBatch } from '../batch/useBatch';
import { FinishCard } from '../common/FinishCard';
import { tx } from '../common/text';
import type { TaskProps } from '../types';
import { labelOptions, nextPlace, putLabel, rangeOf, repairLabels, withFixed } from './model';

type OrderTask = Extract<TaskProps['task'], { form: 'order.label' }>;

export function OrderBatch({ task, ctx }: TaskProps<OrderTask>) {
  const { texts } = ctx;
  const groups = task.body.groups;
  const places = useMemo(() => placesOf(groups), [groups]);
  const ranges = useMemo(() => groups.map((_, g) => rangeOf(groups, g)), [groups]);
  const [answers, setAnswers] = useState<(string | null)[]>(() => places.map(() => null));
  /** Vị trí đang chọn của từng dãy. */
  const [current, setCurrent] = useState<number[]>(() => ranges.map((r) => r[0] ?? 0));
  const [missing, setMissing] = useState<number[]>([]);
  const b = useBatch(ctx, { coachFix: tx(texts, 'order.coachFix') });
  const { results, step } = b;

  const select = (g: number, at: number) => setCurrent((c) => c.map((v, i) => (i === g ? at : v)));
  const pick = (g: number, label: string) => {
    ctx.onActivity?.();
    b.clearNudge();
    const range = ranges[g] ?? [];
    const at = current[g] as number;
    const next = putLabel(answers, range, at, label);
    setAnswers(next);
    setMissing((m) => m.filter((i) => next[i] === null));
    select(g, nextPlace(next, range, at));
  };
  const submit = () => {
    const miss = missingOf(answers);
    setMissing(miss);
    if (miss.length) b.remind(tx(texts, 'order.nudge'));
    else void b.submit(answers as string[]);
  };

  /** Dải ô của một dãy, cắt từ dải phẳng; số ghi trên ô là vị trí trong dãy. */
  const strip = (g: number, cells: StripCell[]) =>
    withFixed(groups[g] as (typeof groups)[number], (ranges[g] ?? []).map((i) => ({ ...(cells[i] as StripCell), n: places[i]?.place ?? 0 })));

  const fixing = step ? places[step.item] : undefined;
  const fixGroup = fixing && groups[fixing.group];
  const where = step ? [fixGroup?.name, tx(texts, 'order.place', { place: step.n })].filter(Boolean).join(' · ') : '';

  return (
    <div className="t-stack" data-form={task.form}>
      {!results && (
        <Card title={tx(texts, 'order.title')} aside={tx(texts, 'common.answered', { done: answers.filter((a) => a !== null).length, n: places.length })} data-testid="work-card">
          {groups.map((group, g) => {
            const range = ranges[g] ?? [];
            const at = current[g] as number;
            const label = group.name ?? tx(texts, 'order.title');
            return (
              <section key={g} className="t-seq" aria-label={label}>
                {group.name && <h3 className="t-group__name">{group.name}</h3>}
                <ResultStrip
                  cells={strip(g, workCells(answers, at, missing))}
                  columns={group.labels.length}
                  onPick={(i) => {
                    ctx.onActivity?.();
                    select(g, range[group.fixedFirst ? i - 1 : i] as number);
                  }}
                />
                <OptionGrid label={`${label} · ${tx(texts, 'order.place', { place: places[at]?.place ?? 1 })}`} options={labelOptions(group, answers, range, at)} columns={group.labels.length} onPick={(l) => pick(g, l)} />
              </section>
            );
          })}
          <SubmitButton label={tx(texts, 'common.submit')} nudge={b.nudge} busy={b.busy} onClick={submit}>
            <StatusLine kind={b.error ? 'no' : 'none'} text={b.error ?? undefined} />
          </SubmitButton>
        </Card>
      )}
      {results && (
        <FirstTryFrame results={results} texts={texts} scoreKey="order.score">
          {groups.map((group, g) => (
            <section key={g} className="t-seq">
              {group.name && <h3 className="t-group__name">{group.name}</h3>}
              <ResultStrip cells={strip(g, firstTryCells(results))} columns={group.labels.length} />
            </section>
          ))}
        </FirstTryFrame>
      )}
      {b.coach && <Bubble who="coach" text={b.coach} />}
      {results && step && fixing && fixGroup && (
        <RepairCard
          step={step}
          where={where}
          cue={fixGroup.name ? tx(texts, 'order.cueGroup', { group: fixGroup.name, place: step.n }) : tx(texts, 'order.cue', { place: step.n })}
          status={b.status}
          busy={b.busy}
          texts={texts}
        >
          <ResultStrip cells={strip(fixing.group, repairCells(results, b.fixed, step))} columns={fixGroup.labels.length} small />
          <OptionGrid label={where} options={repairLabels(fixGroup, step)} columns={fixGroup.labels.length} onPick={(l) => void b.repair(l, l)} />
        </RepairCard>
      )}
      {b.finish && <FinishCard code={task.code} finish={b.finish} texts={texts} onReset={ctx.onReset} />}
    </div>
  );
}
