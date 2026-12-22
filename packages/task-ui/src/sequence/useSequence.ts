// Luồng chung của khuôn Từng đơn vị (Spec 5.5, 6.2, 7.2): chấm từng đơn vị, sửa ngay trong card, bỏ qua, xem lại, kết thúc.
import type { Finish, KeepResponse, TryLabel, UnitStep } from '@gsec/content';
import type { StatusKind } from '@gsec/ui';
import { useEffect, useRef, useState } from 'react';
import { numParam, tx } from '../common/text';
import type { TaskCtx, Work } from '../types';
import { nextViewing, type DoneUnit } from './model';

/** Phần chung của mọi kết quả chấm một đơn vị. */
interface Graded {
  ok: boolean;
  label: TryLabel | null;
  step: UnitStep | null;
  finish: Finish | null;
}
export interface SequenceOptions {
  /** Khóa chữ của dòng báo đạt. */
  okText?: string;
  /** Đạt hoặc bỏ qua xong thì đợi học sinh bấm Next mới sang đơn vị sau (60146). */
  hold?: boolean;
}

export function useSequence(ctx: TaskCtx, { okText = 'common.correct', hold = false }: SequenceOptions = {}) {
  const { texts, params } = ctx;
  const from = ctx.resume?.flow === 'sequence' ? ctx.resume : null;
  /** Đơn vị đang làm; bằng tổng số khi đã xong. */
  const [at, setAt] = useState(from?.done.length ?? 0);
  const [done, setDone] = useState<DoneUnit[]>(from?.done ?? []);
  const [step, setStep] = useState<UnitStep | null>(from?.step ?? null);
  const [status, setStatus] = useState<{ kind: StatusKind; text?: string }>({ kind: 'none' });
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const [finish, setFinish] = useState<Finish | null>(null);
  /** Đơn vị đã xong, đang đợi bấm Next; `finish` là card kết thúc nếu đó là đơn vị cuối. */
  const [waiting, setWaiting] = useState<{ finish: Finish | null } | null>(null);
  const wait = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (wait.current) clearTimeout(wait.current);
  }, []);

  const advance = (f: Finish | null) => {
    setWaiting(null);
    setStatus({ kind: 'none' });
    setStep(null);
    setAt((n) => n + 1);
    setBusy(false);
    if (!f) return;
    setFinish(f);
    ctx.onDone(f);
  };
  const complete = (unit: DoneUnit, f: Finish | null, delay: number) => {
    setDone((d) => [...d, unit]);
    if (hold) {
      setStep(null);
      setBusy(false);
      setWaiting({ finish: f });
    } else if (delay) wait.current = setTimeout(() => advance(f), delay);
    else advance(f);
  };

  /** Gửi một lần làm. `read` rút phần cần hiện khi đạt và lý do khi chưa đạt; lỗi mạng thì ném lại cho nơi gọi tự báo. */
  const attempt = async <R extends Graded>(
    call: () => Promise<R>,
    read: { unit: (r: R) => Omit<DoneUnit, 'label'>; no?: (r: R) => string; /** Dòng báo đạt đã điền chữ, thay cho `okText`. */ ok?: (r: R) => string },
  ): Promise<R> => {
    ctx.onActivity?.();
    setBusy(true);
    let r: R;
    try {
      r = await call();
    } catch (e) {
      setBusy(false);
      throw e;
    }
    if (r.ok) {
      setStatus({ kind: 'ok', text: read.ok?.(r) ?? tx(texts, okText) });
      complete({ ...read.unit(r), label: r.label ?? 'first' }, r.finish, numParam(params, 'stepMs', 700));
    } else {
      setStatus({ kind: 'no', text: tx(texts, read.no?.(r) ?? 'common.notYet') });
      setStep(r.step);
      setBusy(false);
    }
    return r;
  };
  /** Báo một lý do không gửi hoặc không chấm được. */
  const report = (key: string) => setStatus({ kind: 'no', text: tx(texts, key) });
  const sendFailed = () => report('common.sendFailConn');

  /** Bỏ qua hoặc giữ đơn vị đang làm; máy chủ kiểm đã được phép chưa. `work`: bài gửi kèm khi AI không xét được. */
  const moveOn = async (unit: (r: KeepResponse) => Omit<DoneUnit, 'label'>, unchecked = false, work?: Work) => {
    if (busy) return;
    ctx.onActivity?.();
    setBusy(true);
    try {
      const r = await (work ? ctx.api.keep(at, unchecked, work) : ctx.api.keep(at, unchecked));
      setStatus({ kind: 'none' });
      complete({ ...unit(r), label: r.label }, r.finish, 0);
    } catch {
      sendFailed();
      setBusy(false);
    }
  };

  const next = () => {
    ctx.onActivity?.();
    if (waiting) advance(waiting.finish);
  };

  /** Bấm ô trên thanh tiến độ: chỉ xem, không đổi trạng thái đang làm. */
  const pick = (i: number) => {
    ctx.onActivity?.();
    setViewing((v) => nextViewing(done, v, i));
  };
  /** Xóa dòng trạng thái khi bắt đầu lần làm mới. */
  const clearStatus = () => setStatus({ kind: 'none' });

  return { resumed: from?.last ?? null, at, done, step, status, busy, viewing, finish, waiting: waiting !== null, last: Boolean(waiting?.finish), attempt, report, sendFailed, moveOn, next, pick, clearStatus };
}
