// Ba card của khuôn Cả bài cho dạng Chọn (Spec 6.1): làm bài, First try, Try again.
import type { ItemResult, RepairStep } from '@gsec/content';
import { Card, Divider, Guide, HintBox, MatrixTable, OptionGrid, ResultStrip, StatusLine, SubmitButton, type StatusKind } from '@gsec/ui';
import { tx, type Texts } from '../common/text';
import {
  firstTryCells,
  optionColumns,
  repairCells,
  repairOptions,
  repairRows,
  stripColumns,
  workCells,
  workOptions,
  type ChooseView,
} from './model';

export function WorkCard({
  view,
  answers,
  current,
  missing,
  nudge,
  busy,
  status,
  texts,
  onCell,
  onPick,
  onSubmit,
}: {
  view: ChooseView;
  answers: (string | null)[];
  current: number;
  missing: number[];
  nudge: string | null;
  busy: boolean;
  status: string | null;
  texts: Texts;
  onCell: (i: number) => void;
  onPick: (row: number, value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <Card title={tx(texts, 'common.yourAnswers')} aside={tx(texts, 'common.items', { n: view.n })} data-testid="work-card">
      {view.display === 'table' ? (
        <MatrixTable
          labels={view.choices}
          labelSub={view.labelSub}
          caption={tx(texts, 'common.yourAnswers')}
          rows={answers.map((a, i) => ({ n: i + 1, value: a, state: 'open', missing: missing.includes(i) }))}
          onPick={onPick}
        />
      ) : (
        <>
          <ResultStrip cells={workCells(answers, current, missing)} columns={stripColumns(view)} onPick={onCell} />
          <OptionGrid
            label={tx(texts, 'common.item', { n: current + 1 })}
            options={workOptions(view, answers, current)}
            columns={optionColumns(view)}
            onPick={(v) => onPick(current, v)}
          />
        </>
      )}
      <StatusLine kind={status ? 'no' : 'none'} text={status ?? undefined} />
      <SubmitButton label={tx(texts, 'common.submit')} nudge={nudge} busy={busy} onClick={onSubmit} />
    </Card>
  );
}

export function FirstTryCard({ view, results, texts }: { view: ChooseView; results: ItemResult[]; texts: Texts }) {
  const ok = results.filter((r) => r.ok).length;
  return (
    <Card title={tx(texts, 'common.firstTry')} aside={tx(texts, 'choose.score', { ok, total: results.length })} data-testid="first-try-card">
      <ResultStrip cells={firstTryCells(results)} columns={stripColumns(view)} />
    </Card>
  );
}

export function TryAgainCard({
  view,
  results,
  fixed,
  step,
  status,
  busy,
  hasAudio,
  texts,
  onPick,
}: {
  view: ChooseView;
  results: ItemResult[];
  fixed: Record<number, string>;
  step: RepairStep;
  status: { kind: StatusKind; text?: string };
  busy: boolean;
  hasAudio: boolean;
  texts: Texts;
  onPick: (value: string) => void;
}) {
  const where = tx(texts, 'common.item', { n: step.n });
  const aside = step.count > 1 ? `${where} · ${tx(texts, 'common.of', { index: step.order, total: step.count })}` : where;
  return (
    <Card title={tx(texts, 'common.tryAgain')} aside={aside} data-testid="try-again-card">
      <Guide text={tx(texts, hasAudio ? 'choose.cueAudio' : 'choose.cue', { n: step.n })} />
      <HintBox key={`${step.item}-${step.tryNo}`} hint={step.hint} vi={step.vi} viLabel={tx(texts, 'common.vi')} count={`${Math.min(3, step.tryNo - 1)}/3`} />
      <Divider />
      <fieldset className="t-fieldset" disabled={busy}>
        {view.display === 'table' ? (
          <MatrixTable labels={view.choices} labelSub={view.labelSub} caption={where} rows={repairRows(results, fixed, step)} onPick={(_, v) => onPick(v)} />
        ) : (
          <>
            <ResultStrip cells={repairCells(results, fixed, step)} columns={stripColumns(view)} small />
            <OptionGrid label={where} options={repairOptions(view, step)} columns={optionColumns(view)} onPick={onPick} />
          </>
        )}
      </fieldset>
      <StatusLine kind={status.kind} text={status.text} />
    </Card>
  );
}
