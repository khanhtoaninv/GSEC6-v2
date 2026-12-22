// Khuôn Cả bài cho Chọn ma trận và ngân hàng (Spec 6.1, 7.2): làm bài → First try → Try again → kết thúc.
import { Bubble } from '@gsec/ui';
import { useEffect, useMemo, useState } from 'react';
import { useBatch } from '../batch/useBatch';
import { FinishCard } from '../common/FinishCard';
import { ListenCard } from '../common/ListenCard';
import { playerOf } from '../common/player';
import { tx } from '../common/text';
import type { TaskProps } from '../types';
import { WorkCard, FirstTryCard, TryAgainCard } from './Cards';
import { missingOf, nextEmpty, putChoice, viewOf } from './model';

type ChooseTask = Extract<TaskProps['task'], { form: 'choose.matrix' | 'choose.bank' }>;

export function ChooseBatch({ task, ctx }: TaskProps<ChooseTask>) {
  const { texts, params } = ctx;
  const view = useMemo(() => viewOf(task, params), [task, params]);
  const audio = task.body.audio;
  const { clock, audioRate, loadAudio } = ctx;
  const sound = useMemo(() => ({ clock, audioRate, loadAudio }), [clock, audioRate, loadAudio]);
  const player = useMemo(() => playerOf(audio?.segments, audio?.file, sound), [audio, sound]);
  useEffect(() => () => player?.dispose(), [player]);

  // Mở tiếp bài dở thì lượt đầu đã nộp, tức là đã nghe hết lượt 1.
  const [heard, setHeard] = useState(!player || ctx.resume !== undefined);
  const [answers, setAnswers] = useState<(string | null)[]>(() => Array(view.n).fill(null));
  const [current, setCurrent] = useState(0);
  const [missing, setMissing] = useState<number[]>([]);
  const b = useBatch(ctx, { coachFix: tx(texts, 'common.coachFix'), beforeFinish: () => player?.stop() });
  const { results, step, finish } = b;

  const pick = (row: number, value: string) => {
    ctx.onActivity?.();
    setAnswers((prev) => {
      const next = putChoice(view, prev, row, value);
      if (view.display === 'box') setCurrent(nextEmpty(next, row));
      return next;
    });
    setMissing((m) => m.filter((i) => i !== row));
    b.clearNudge();
  };

  const submit = () => {
    const miss = missingOf(answers);
    setMissing(miss);
    if (miss.length) b.remind(view.n === 1 ? tx(texts, 'choose.nudgeOne') : tx(texts, 'choose.nudge', { n: view.n }));
    else void b.submit(answers as string[]);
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
          nudge={b.nudge}
          busy={b.busy}
          status={b.error}
          texts={texts}
          onCell={(i) => {
            ctx.onActivity?.();
            setCurrent(i);
          }}
          onPick={pick}
          onSubmit={submit}
        />
      )}
      {results && <FirstTryCard view={view} results={results} texts={texts} />}
      {b.coach && <Bubble who="coach" text={b.coach} />}
      {results && step && listen}
      {results && step && (
        <TryAgainCard
          view={view}
          results={results}
          fixed={b.fixed}
          step={step}
          status={b.status}
          busy={b.busy}
          hasAudio={Boolean(audio)}
          texts={texts}
          onPick={(v) => void b.repair(v, v)}
        />
      )}
      {finish && <FinishCard code={task.code} finish={finish} texts={texts} onReset={ctx.onReset} file={audio?.file} sound={sound} />}
    </div>
  );
}
