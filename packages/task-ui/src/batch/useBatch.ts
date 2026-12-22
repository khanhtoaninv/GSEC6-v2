// Luồng chung của khuôn Cả bài (Spec 6.1, 7.2): nộp lượt đầu → sửa từng chỗ → card kết thúc.
import type { Answer, Finish, ItemResult, RepairStep } from '@gsec/content';
import { useNudge, type StatusKind } from '@gsec/ui';
import { useEffect, useRef, useState } from 'react';
import { numParam, tx } from '../common/text';
import type { TaskCtx } from '../types';

export function useBatch(ctx: TaskCtx, opts: { coachFix: string; beforeFinish?: () => void }) {
  const { texts, params } = ctx;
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
    opts.beforeFinish?.();
    setStep(null);
    setFinish(f);
    ctx.onDone(f);
  };

  /** Nhắc "chưa điền đủ" trên nút Submit. */
  const remind = (text: string) => {
    ctx.onActivity?.();
    showNudge(text);
  };

  const submit = async (answers: Answer[]) => {
    ctx.onActivity?.();
    setBusy(true);
    setError(null);
    try {
      const r = await ctx.api.first(answers);
      setResults(r.results);
      if (r.finish) done(r.finish);
      else {
        setStep(r.step);
        setCoach(opts.coachFix);
      }
    } catch {
      setError(tx(texts, 'common.sendAnswersFail'));
    } finally {
      setBusy(false);
    }
  };

  /** Một lần sửa; `shown` là chữ hiện ở ô câu đã sửa xong. */
  const repair = async (answer: Answer, shown: string) => {
    if (!step || busy) return;
    ctx.onActivity?.();
    setBusy(true);
    try {
      const r = await ctx.api.repair(step.item, answer);
      if (r.ok) {
        setStatus({ kind: 'ok', text: tx(texts, 'common.correct') });
        setFixed((f) => ({ ...f, [step.item]: shown }));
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

  return { busy, error, results, step, fixed, status, finish, coach, nudge, clearNudge, remind, submit, repair };
}
