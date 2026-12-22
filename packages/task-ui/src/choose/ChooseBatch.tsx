// Khuôn Cả bài cho Chọn ma trận và ngân hàng (Spec 6.1, 7.2): làm bài → First try → Try again → kết thúc.
import type { Finish, ItemResult, RepairStep } from '@gsec/content';
import { Bubble, simulatedPlayer, useNudge, type StatusKind } from '@gsec/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FinishCard } from '../common/FinishCard';
import { ListenCard } from '../common/ListenCard';
import { numParam, tx } from '../common/text';
import type { TaskProps } from '../types';
import { WorkCard, FirstTryCard, TryAgainCard } from './Cards';
import { missingOf, nextEmpty, viewOf } from './model';

type ChooseTask = Extract<TaskProps['task'], { form: 'choose.matrix' | 'choose.bank' }>;

export function ChooseBatch({ task, ctx }: TaskProps<ChooseTask>) {
  const { texts, params } = ctx;
  const view = useMemo(() => viewOf(task, params), [task, params]);
  const audio = task.body.audio;
  const player = useMemo(
    () => (audio && audio.segments.length ? simulatedPlayer(Math.max(...audio.segments.map((s) => s.end)), ctx.clock, ctx.audioRate) : null),
    [audio, ctx.clock, ctx.audioRate],
  );
  useEffect(() => () => player?.dispose(), [player]);

  const [heard, setHeard] = useState(!player);
  const [answers, setAnswers] = useState<(string | null)[]>(() => Array(view.n).fill(null));
  const [current, setCurrent] = useState(0);
  const [missing, setMissing] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ItemResult[] | null>(null);
  const [step, setStep] = useState<RepairStep | null>(null);
  const [fixed, setFixed] = useState<Record<number, string>>({});
  const [status, setStatus] = useState<{ kind: StatusKind; text?: string }>({ kind: 'none' });
  const [finish, setFinish] = useState<Finish | null>(null);
  /** Lời Coach sau First try có câu sai (A6), đặt ngay dưới card First try. */
  const [coach, setCoach] = useState<string | null>(null);
  const { text: nudge, nudge: showNudge, clear: clearNudge } = useNudge(numParam(params, 'nudgeMs', 2600));
  const wait = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (wait.current) clearTimeout(wait.current);
  }, []);

  const done = (f: Finish) => {
    player?.stop();
    setStep(null);
    setFinish(f);
    ctx.onDone(f);
  };

  const pick = (row: number, value: string) => {
    ctx.onActivity?.();
    setAnswers((prev) => {
      const next = prev.map((a, i) => (i === row ? value : a));
      if (view.display === 'box') setCurrent(nextEmpty(next, row));
      return next;
    });
    setMissing((m) => m.filter((i) => i !== row));
    clearNudge();
  };

  const submit = async () => {
    ctx.onActivity?.();
    const miss = missingOf(answers);
    if (miss.length) {
      setMissing(miss);
      showNudge(tx(texts, 'choose.nudge', { n: view.n }));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const r = await ctx.api.first(answers as string[]);
      setResults(r.results);
      if (r.finish) done(r.finish);
      else {
        setStep(r.step);
        setCoach(tx(texts, 'common.coachFix'));
      }
    } catch {
      setError(tx(texts, 'common.sendAnswersFail'));
    } finally {
      setBusy(false);
    }
  };

  const repair = async (value: string) => {
    if (!step || busy) return;
    ctx.onActivity?.();
    setBusy(true);
    try {
      const r = await ctx.api.repair(step.item, value);
      if (r.ok) {
        setStatus({ kind: 'ok', text: tx(texts, 'common.correct') });
        setFixed((f) => ({ ...f, [step.item]: value }));
        wait.current = setTimeout(() => {
          setStatus({ kind: 'none' });
          setBusy(false);
          if (r.finish) done(r.finish);
          else setStep(r.step);
        }, numParam(params, 'stepMs', 650));
        return;
      }
      setStatus({ kind: 'no', text: tx(texts, 'common.notYet') });
      setStep(r.step);
    } catch {
      setStatus({ kind: 'no', text: tx(texts, 'common.sendFailConn') });
    }
    setBusy(false);
  };

  const listen =
    audio && player && !finish ? (
      <ListenCard key="listen" audio={audio} player={player} heard={heard} onHeard={() => setHeard(true)} texts={texts} />
    ) : null;

  return (
    <div className="t-stack" data-form={task.form}>
      {!results && listen}
      {heard && !results && (
        <WorkCard
          view={view}
          answers={answers}
          current={current}
          missing={missing}
          nudge={nudge}
          busy={busy}
          status={error}
          texts={texts}
          onCell={(i) => {
            ctx.onActivity?.();
            setCurrent(i);
          }}
          onPick={pick}
          onSubmit={() => void submit()}
        />
      )}
      {results && <FirstTryCard view={view} results={results} texts={texts} />}
      {coach && <Bubble who="coach" text={coach} />}
      {results && step && listen}
      {results && step && (
        <TryAgainCard
          view={view}
          results={results}
          fixed={fixed}
          step={step}
          status={status}
          busy={busy}
          hasAudio={Boolean(audio)}
          texts={texts}
          onPick={(v) => void repair(v)}
        />
      )}
      {finish && <FinishCard code={task.code} finish={finish} texts={texts} onReset={ctx.onReset} clock={ctx.clock} audioRate={ctx.audioRate} />}
    </div>
  );
}
