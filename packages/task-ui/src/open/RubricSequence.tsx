// Phần chung của các bài mở làm từng phần do AI xét (Spec 7.1, 8.5): viết theo khung, đoạn văn, bài nói.
// Chưa đạt thì sửa ngay trong card hoặc giữ bài từ góp ý đầu tiên; AI không dùng được thì giữ bài chưa chấm (Q4, Q5 của GĐ3).
import type { UnitResponse } from '@gsec/content';
import { Guide, SaidQuote, type EntryMode } from '@gsec/ui';
import { useState, type ReactNode } from 'react';
import { ExitButton } from '../common/ExitButton';
import { FinishCard } from '../common/FinishCard';
import { tx } from '../common/text';
import { aiProblem } from '../common/useRecording';
import { SequenceCard } from '../sequence/SequenceCard';
import type { DoneUnit } from '../sequence/model';
import { useSequence } from '../sequence/useSequence';
import type { TaskCtx, Work } from '../types';

export interface EntryProps {
  unit: number;
  /** Lần làm của phần này; đổi thì vùng nhập trống lại. */
  round: number;
  busy: boolean;
  fixing: boolean;
  /** Đang xem lại phần khác. */
  paused: boolean;
  onSubmit: (answer: string, mode: EntryMode) => void;
}

export interface RubricConfig {
  form: string;
  code: string;
  total: number;
  title: (n: number) => string;
  /** Khóa chữ khi đạt, khi còn điểm cần xem, và nút giữ bài. */
  text: { ok: string; bad: string; exit: string };
  /** Chữ báo đạt khi cần điền lời khen của AI. */
  okLine?: (praise: string | null) => string;
  cue: (praise: string | null) => string;
  prompt: (i: number, fixing: boolean, active: boolean) => ReactNode;
  entry: (p: EntryProps) => ReactNode;
  review?: (d: DoneUnit, i: number) => ReactNode;
  /** Dải thay thanh ô; `met` là kết quả từng tiêu chí của lần chấm gần nhất. */
  strip?: (met: boolean[] | null) => ReactNode;
}

export function RubricSequence({ config: c, ctx, above }: { config: RubricConfig; ctx: TaskCtx; above?: ReactNode }) {
  const { texts } = ctx;
  const s = useSequence(ctx, { okText: c.text.ok });
  /** Lần gửi gần nhất đã được xét mà chưa đạt. */
  const [said, setSaid] = useState(s.resumed?.answer ?? '');
  const [praise, setPraise] = useState<string | null>(s.resumed?.praise ?? null);
  const [met, setMet] = useState<boolean[] | null>(s.resumed?.met ?? null);
  /** Bài vừa gửi mà AI không xét được. */
  const [stuck, setStuck] = useState<Work | null>(null);

  const submit = async (answer: string, mode: EntryMode) => {
    if (s.busy) return;
    setStuck(null);
    try {
      const r = await s.attempt<UnitResponse>(() => ctx.api.unit(s.at, answer, mode), {
        unit: () => ({ answer }),
        no: () => c.text.bad,
        ...(c.okLine ? { ok: (x: UnitResponse) => c.okLine?.(x.praise ?? null) ?? '' } : {}),
      });
      setSaid(answer);
      setPraise(r.praise ?? null);
      setMet(r.met ?? null);
    } catch (e) {
      const problem = aiProblem(e);
      if (problem) setStuck({ answer, mode });
      s.report(problem ?? 'common.sendFailConn');
    }
  };
  const keep = async () => {
    const work = stuck;
    if (work) setMet(null);
    await s.moveOn((r) => ({ answer: r.answer ?? work?.answer ?? said }), work !== null, work ?? undefined);
    setStuck(null);
  };

  const { step } = s;
  const fixing = step !== null;
  const canRetry = step?.canRetry ?? true;
  return (
    <div className="t-stack" data-form={c.form}>
      {!s.finish && above}
      <SequenceCard
        title={c.title}
        total={c.total}
        view={s}
        texts={texts}
        strip={c.strip?.(met)}
        review={c.review}
        note={ctx.aiSimulated ? tx(texts, 'open.aiSim') : undefined}
        prompt={s.at < c.total && c.prompt(s.at, fixing, s.viewing === null)}
        fixing={
          <>
            {canRetry && <Guide text={c.cue(praise)} />}
            <SaidQuote label={tx(texts, 'input.youSaid')} text={said} />
          </>
        }
      >
        {canRetry && c.entry({ unit: s.at, round: step?.tryNo ?? 0, busy: s.busy, fixing, paused: s.viewing !== null, onSubmit: (answer, mode) => void submit(answer, mode) })}
        {(step?.exit || stuck) && <ExitButton label={tx(texts, c.text.exit)} busy={s.busy} onClick={() => void keep()} />}
      </SequenceCard>
      {s.finish && <FinishCard code={c.code} finish={s.finish} texts={texts} onReset={ctx.onReset} />}
    </div>
  );
}
