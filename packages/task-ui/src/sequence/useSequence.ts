// Luồng chung của khuôn Từng đơn vị (Spec 5.5, 6.2, 7.2): chấm từng câu, sửa ngay trong card, xem lại, kết thúc.
import type { Finish, UnitStep } from '@gsec/content';
import type { EntryMode, StatusKind } from '@gsec/ui';
import { useEffect, useRef, useState } from 'react';
import { numParam, tx } from '../common/text';
import type { TaskCtx } from '../types';
import { nextViewing, type DoneUnit } from './model';

export function useSequence(ctx: TaskCtx) {
  const { texts, params } = ctx;
  /** Đơn vị đang làm; bằng tổng số khi đã xong. */
  const [at, setAt] = useState(0);
  const [done, setDone] = useState<DoneUnit[]>([]);
  const [step, setStep] = useState<UnitStep | null>(null);
  const [status, setStatus] = useState<{ kind: StatusKind; text?: string }>({ kind: 'none' });
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const [finish, setFinish] = useState<Finish | null>(null);
  const wait = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (wait.current) clearTimeout(wait.current);
  }, []);

  const submit = async (answer: string, mode: EntryMode) => {
    if (busy) return;
    ctx.onActivity?.();
    setBusy(true);
    try {
      const r = await ctx.api.unit(at, answer, mode);
      if (r.ok) {
        setDone((d) => [...d, { answer, label: r.label ?? 'first' }]);
        setStatus({ kind: 'ok', text: tx(texts, 'common.correct') });
        wait.current = setTimeout(() => {
          setStatus({ kind: 'none' });
          setStep(null);
          setAt(at + 1);
          setBusy(false);
          if (!r.finish) return;
          setFinish(r.finish);
          ctx.onDone(r.finish);
        }, numParam(params, 'stepMs', 700));
        return;
      }
      setStatus({ kind: 'no', text: tx(texts, 'common.notYet') });
      setStep(r.step);
    } catch {
      setStatus({ kind: 'no', text: tx(texts, 'common.sendFailConn') });
    }
    setBusy(false);
  };

  /** Bấm ô trên thanh tiến độ: chỉ xem, không đổi trạng thái đang làm. */
  const pick = (i: number) => {
    ctx.onActivity?.();
    setViewing((v) => nextViewing(done, v, i));
  };

  return { at, done, step, status, busy, viewing, finish, submit, pick };
}
