// Study with AI (60116, 60136, 60155, 60166, 60176, 60185; Spec 3.3, 8.5): card nguồn → Start speaking → Question 1 → Question 2.
// Câu hỏi nằm trong card kèm nút nghe; không bao giờ hiện điểm.
import { Button, DialogPair, ListenButton, SourceCard } from '@gsec/ui';
import { useState } from 'react';
import { Tag } from '../common/Tag';
import { tx, type Texts } from '../common/text';
import type { TaskCtx, TaskProps } from '../types';
import { RubricSequence } from './RubricSequence';
import { TalkEntry } from './TalkEntry';

type TalkTask = Extract<TaskProps['task'], { form: 'open.talk' }>;
type Look = TalkTask['body']['sourceStyle'];

const SOURCE_TITLE: Record<Look, string> = { list: 'talk.srcTitle', cards: 'talk.srcCard', paragraph: 'talk.srcPara' };

function Source({ body, source, texts }: { body: TalkTask['body']; source: TaskCtx['source']; texts: Texts }) {
  const { sourceTitle, sourceStyle, demoNotes } = body;
  const title = sourceTitle ?? tx(texts, SOURCE_TITLE[sourceStyle]);
  return (
    <SourceCard
      title={source?.code ? `${title} · ${source.code}` : title}
      tag={tx(texts, source?.saved ? 'talk.srcSaved' : 'talk.srcDemo')}
      note={tx(texts, 'talk.srcNote')}
      look={sourceStyle}
      lines={source?.lines ?? demoNotes.map((text) => ({ text }))}
      labels={{ show: 'Show', hide: 'Hide' }}
    />
  );
}

/** Khoảng giây của câu hỏi thêm; tham số thiếu hoặc hỏng thì dùng mặc định của Task Form. */
function q2Range(v: unknown): { min: number; max: number } {
  const [min, max] = Array.isArray(v) ? (v as unknown[]) : [];
  return typeof min === 'number' && typeof max === 'number' ? { min, max } : { min: 5, max: 15 };
}

export function TalkSequence({ task, ctx }: TaskProps<TalkTask>) {
  const { texts, params, voice } = ctx;
  const { body } = task;
  const { time } = body;
  const [started, setStarted] = useState(ctx.resume !== undefined);
  const questions = [body.prompt, body.followUp];
  const source = <Source body={body} source={ctx.source} texts={texts} />;
  const title = (n: number) => tx(texts, 'talk.title', { n });
  if (!started) {
    return (
      <div className="t-stack" data-form={task.form}>
        {source}
        <Button
          surface="phone"
          tier="main"
          variant="pri"
          onClick={() => {
            ctx.onActivity?.();
            setStarted(true);
          }}
        >
          {tx(texts, 'talk.start', { time })}
        </Button>
      </div>
    );
  }
  return (
    <RubricSequence
      ctx={ctx}
      above={source}
      config={{
        form: task.form,
        code: task.code,
        total: questions.length,
        title,
        text: { ok: 'talk.ok', bad: 'talk.bad', exit: 'talk.exit' },
        okLine: (praise) => tx(texts, 'talk.ok', { good: praise ?? tx(texts, 'talk.good') }),
        cue: (praise) => tx(texts, 'talk.cue', { good: praise ?? tx(texts, 'talk.goodStart') }),
        prompt: (i, fixing, active) => (
          <>
            <div className="t-question">
              {voice && <ListenButton voice={voice} text={questions[i] ?? ''} paused={!active} />}
              <p>{questions[i]}</p>
            </div>
            {!fixing && <p className="g-help">{i === 0 ? tx(texts, 'talk.help1', { time }) : tx(texts, 'talk.help2', q2Range(params.q2Sec))}</p>}
          </>
        ),
        review: (d, i) => (
          <div className="t-review">
            <Tag label={d.label} texts={texts} />
            <DialogPair coach={{ label: 'Coach', text: questions[i] }} you={{ label: 'You', text: d.answer }} />
          </div>
        ),
        entry: (p) => <TalkEntry key={`${p.unit}-${p.round}`} unit={p.unit} busy={p.busy} paused={p.paused} label={title(p.unit + 1)} ctx={ctx} onSubmit={p.onSubmit} />,
      }}
    />
  );
}
