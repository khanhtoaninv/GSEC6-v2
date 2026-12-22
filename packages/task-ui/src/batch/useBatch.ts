// Luồng chung của khuôn Cả bài (Spec 6.1, 7.2): nộp lượt đầu → sửa từng chỗ → card kết thúc.
import type { Answer, Finish, ItemResult, RepairStep } from '@gsec/content';
import { useNudge, type StatusKind } from '@gsec/ui';
import { useEffect, useRef, useState } from 'react';
import { numParam, tx } from '../common/text';
import { aiProblem } from '../common/useRecording';
import type { TaskCtx } from '../types';

export interface BatchOptions {
  coachFix: string;
  beforeFinish?: () => void;
  /** Bài AI xét (biểu mẫu): báo riêng khi AI không dùng được và đổi chữ đạt, chưa đạt. */
  ai?: { ok: string; no: string; sendFail: string };
}

export function useBatch(ctx: TaskCtx, opts: BatchOptions) {
  const { texts, params } = ctx;
  const from = ctx.resume?.flow === 'batch' ? ctx.resume : null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** AI không xét được lần nộp vừa rồi. */
  const [aiDown, setAiDown] = useState(false);
  const [results, setResults] = useState<ItemResult[] | null>(from?.results ?? null);
  const [step, setStep] = useState<RepairStep | null>(from?.step ?? null);
  const [fixed, setFixed] = useState<Record<number, string>>(() => Object.fromEntries((from?.fixed ?? []).flatMap((x, i) => (x === null ? [] : [[i, x]]))));
  const [status, setStatus] = useState<{ kind: StatusKind; text?: string }>({ kind: 'none' });
  const [finish, setFinish] = useState<Finish | null>(null);
  /** Lời Coach sau First try có câu sai (A6), đặt ngay dưới card First try. */
  const [coach, setCoach] = useState<string | null>(from ? opts.coachFix : null);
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

  const submit = async (answers: Answer[], unchecked = false) => {
    ctx.onActivity?.();
    setBusy(true);
    setError(null);
    setAiDown(false);
    try {
      const r = await (unchecked ? ctx.api.first(answers, true) : ctx.api.first(answers));
      setResults(r.results);
      if (r.finish) done(r.finish);
      else {
        setStep(r.step);
        setCoach(opts.coachFix);
      }
    } catch (e) {
      const ai = opts.ai && aiProblem(e);
      setAiDown(Boolean(ai));
      setError(tx(texts, ai || opts.ai?.sendFail || 'common.sendAnswersFail'));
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
        setStatus({ kind: 'ok', text: tx(texts, opts.ai?.ok ?? 'common.correct') });
        setFixed((f) => ({ ...f, [step.item]: shown }));
        wait.current = setTimeout(() => {
          setStatus({ kind: 'none' });
          setBusy(false);
          if (r.finish) done(r.finish);
          else setStep(r.step);
        }, numParam(params, 'stepMs', 650));
        return;
      }
      setStatus({ kind: 'no', text: tx(texts, opts.ai?.no ?? 'common.notYet') });
      setStep(r.step);
    } catch (e) {
      setStatus({ kind: 'no', text: tx(texts, (opts.ai && aiProblem(e)) || 'common.sendFailConn') });
    }
    setBusy(false);
  };

  /** Giữ dòng đang sửa như hiện tại (Keep it) rồi sang chỗ kế. */
  const keep = async () => {
    if (!step || busy) return;
    ctx.onActivity?.();
    setBusy(true);
    try {
      const r = await ctx.api.keep(step.item, false);
      setStatus({ kind: 'none' });
      if (r.finish) done(r.finish);
      else setStep(r.step ?? null);
    } catch {
      setStatus({ kind: 'no', text: tx(texts, 'common.sendFailConn') });
    }
    setBusy(false);
  };

  /** Chữ mới nhất của một câu: lần sửa gần nhất khi mở tiếp bài dở, còn lại là lượt đầu. */
  const latest = (item: number) => (from?.step.item === item ? from.last : null) ?? results?.[item]?.answer ?? '';

  return { latest, busy, error, aiDown, results, step, fixed, status, finish, coach, nudge, clearNudge, remind, submit, repair, keep };
}
