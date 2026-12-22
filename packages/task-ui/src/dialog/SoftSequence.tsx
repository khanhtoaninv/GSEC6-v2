// Phần chung của hai bài Khóa mềm (Spec 8.5): 60145 trả lời Coach, 60146 hỏi Coach. Câu đã xong thành bong bóng hội thoại
// phía trên, card làm bài luôn nằm sau cùng; lần chưa đạt chỉ nằm trong card (Bộ tiêu chuẩn, "Kiểu hội thoại").
import type { UnitResponse } from '@gsec/content';
import { Bubble, DialogPair, SaidQuote, type EntryMode } from '@gsec/ui';
import { useState, type ReactNode } from 'react';
import { ExitButton } from '../common/ExitButton';
import { FinishCard } from '../common/FinishCard';
import { Tag } from '../common/Tag';
import { numParam, tx } from '../common/text';
import { SequenceCard } from '../sequence/SequenceCard';
import { SpeakType, type EntryTexts } from '../sequence/SpeakType';
import type { DoneUnit } from '../sequence/model';
import { useEntryMode } from '../sequence/useEntryMode';
import { useSequence } from '../sequence/useSequence';
import type { TaskCtx } from '../types';

export interface Turn {
  who: 'coach' | 'me';
  text: string;
  /** Nhãn khi đây là câu mẫu của App. */
  example?: string | undefined;
}

export interface SoftConfig {
  form: string;
  code: string;
  body: { modes?: EntryMode[] | undefined; defaultMode?: EntryMode | undefined };
  total: number;
  keys: EntryTexts;
  text: { title: string; ok: string; short: string; example: string };
  /** Các lượt lời của đơn vị đã xong. */
  turns: (i: number, mine: Turn, d: DoneUnit) => Turn[];
  /** Phần đề của đơn vị; `fixing` khi đang ở bước sửa. */
  prompt: (i: number, fixing: boolean, active: boolean) => ReactNode;
  /** Hướng dẫn của bước sửa, trên khối You said. */
  cue?: (i: number) => ReactNode;
  /** Đợi học sinh bấm Next sau mỗi đơn vị (60146); trả phần hiện trong lúc đợi. */
  after?: (last: boolean, next: () => void) => ReactNode;
}

export function SoftSequence({ config: c, ctx }: { config: SoftConfig; ctx: TaskCtx }) {
  const { texts, params } = ctx;
  const s = useSequence(ctx, { okText: c.text.ok, hold: c.after !== undefined });
  const entry = useEntryMode(c.form, c.body, ctx);
  /** Câu chưa đạt gần nhất của đơn vị đang làm. */
  const [said, setSaid] = useState(s.resumed?.answer ?? '');
  const turnsOf = (d: DoneUnit, i: number) =>
    c.turns(i, d.example === undefined ? { who: 'me', text: d.answer } : { who: 'me', text: d.example, example: tx(texts, c.text.example) }, d);
  const submit = async (answer: string, mode: EntryMode) => {
    if (s.busy) return;
    setSaid(answer);
    await s
      .attempt<UnitResponse>(() => ctx.api.unit(s.at, answer, mode), { unit: (r) => ({ answer, reply: r.reply }), no: (r) => (r.note === 'short' ? c.text.short : 'common.notYet') })
      .catch(s.sendFailed);
  };
  const review = (d: DoneUnit, i: number) => {
    const turns = turnsOf(d, i);
    const mine = turns.find((t) => t.who === 'me') as Turn;
    const coach = turns.find((t) => t.who === 'coach');
    return (
      <div className="t-review">
        <Tag label={d.label} texts={texts} />
        <DialogPair order={turns[0]?.who === 'me' ? 'you' : 'coach'} coach={{ label: 'Coach', text: coach?.text }} you={{ label: mine.example ?? 'You', text: mine.text, example: mine.example !== undefined }} />
      </div>
    );
  };
  const active = s.viewing === null && !s.waiting;
  return (
    <div className="t-stack" data-form={c.form}>
      {s.done.length > 0 && (
        <div className="t-talk" role="log">
          {s.done.flatMap((d, i) => turnsOf(d, i).map((t, k) => <Bubble key={`${i}-${k}`} who={t.who} text={t.text} example={t.example} />))}
        </div>
      )}
      <SequenceCard
        title={(n) => tx(texts, c.text.title, { n })}
        total={c.total}
        view={s}
        texts={texts}
        review={review}
        prompt={!s.waiting && s.at < c.total && c.prompt(s.at, s.step !== null, active)}
        fixing={
          <>
            {c.cue?.(s.at)}
            <SaidQuote label={tx(texts, 'input.youSaid')} text={said} />
          </>
        }
      >
        {s.waiting ? (
          c.after?.(s.last, s.next)
        ) : (
          <>
            <SpeakType
              unit={s.at}
              round={s.step?.tryNo ?? 0}
              keys={c.keys}
              label={tx(texts, c.text.title, { n: s.at + 1 })}
              {...entry}
              recorder={ctx.recorder}
              transcribe={ctx.api.transcribe}
              clock={ctx.clock}
              busy={s.busy}
              fixing={s.step !== null}
              paused={s.viewing !== null}
              nudgeMs={numParam(params, 'nudgeMs', 2600)}
              texts={texts}
              onActivity={ctx.onActivity}
              onRecord={() => ctx.voice?.stop()}
              onSubmit={(answer, mode) => void submit(answer, mode)}
            />
            {s.step?.exit && <ExitButton label={tx(texts, 'soft.exit')} busy={s.busy} onClick={() => void s.moveOn((r) => ({ answer: '', example: r.example ?? '', reply: r.reply }))} />}
          </>
        )}
      </SequenceCard>
      {s.finish && <FinishCard code={c.code} finish={s.finish} texts={texts} onReset={ctx.onReset} />}
    </div>
  );
}
