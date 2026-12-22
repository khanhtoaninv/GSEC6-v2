// Nói theo mẫu (60124–60126; Spec 8.4): nghe mẫu, đọc từng từ, câu hoặc dòng trong sách, chấm phát âm.
// Card không hiện chữ luyện đọc: API không gửi xuống trước card kết thúc (Spec 3.4).
import { Guide, ReviewPanel, realClock } from '@gsec/ui';
import { useEffect, useMemo } from 'react';
import { FinishCard } from '../common/FinishCard';
import { Tag } from '../common/Tag';
import { playerOf } from '../common/player';
import { tx } from '../common/text';
import { SequenceCard } from '../sequence/SequenceCard';
import type { DoneUnit } from '../sequence/model';
import { useSequence } from '../sequence/useSequence';
import type { TaskProps } from '../types';
import { ModelCard } from './ModelCard';
import { ReadEntry } from './ReadEntry';

type RepeatTask = Extract<TaskProps['task'], { form: 'repeat' }>;

export function RepeatSequence({ task, ctx }: TaskProps<RepeatTask>) {
  const { texts, clock, audioRate, loadAudio } = ctx;
  const { unitName, focusLabel, units, audio } = task.body;
  const noun = unitName.toLowerCase();
  const s = useSequence(ctx, { okText: 'repeat.passed' });
  const player = useMemo(() => playerOf(audio?.segments, audio?.file, { clock, audioRate, loadAudio }), [audio, clock, audioRate, loadAudio]);
  useEffect(() => () => player?.dispose(), [player]);
  const review = (d: DoneUnit) => (
    <ReviewPanel rows={[{ label: <Tag label={d.label} texts={texts} />, value: d.score === undefined ? '' : tx(texts, 'repeat.score', { score: d.score }) }]} />
  );
  return (
    <div className="t-stack" data-form={task.form}>
      {audio && player && !s.finish && <ModelCard audio={audio} player={player} noun={noun} texts={texts} />}
      <SequenceCard
        title={(n) => `${unitName} ${n}`}
        total={units.length}
        view={s}
        texts={texts}
        lookBack="repeat.lookBack"
        scored
        review={review}
        prompt={
          <>
            <Guide text={tx(texts, 'repeat.read', { noun, n: s.at + 1 })} />
            <Guide text={tx(texts, 'repeat.focus', { focus: focusLabel })} />
          </>
        }
      >
        {ctx.recorder && (
          <ReadEntry
            key={s.at}
            recorder={ctx.recorder}
            clock={clock ?? realClock}
            active={s.viewing === null}
            busy={s.busy}
            exit={s.step?.exit ?? false}
            texts={texts}
            onRecord={() => {
              ctx.onActivity?.();
              player?.stop();
              s.clearStatus();
            }}
            read={(wav) => s.attempt(() => ctx.api.read(s.at, wav), { unit: (r) => ({ answer: '', score: r.score }) })}
            onMoveOn={(unchecked) => void s.moveOn((r) => ({ answer: '', score: r.score }), unchecked)}
          />
        )}
      </SequenceCard>
      {s.finish && <FinishCard code={task.code} finish={s.finish} texts={texts} onReset={ctx.onReset} />}
    </div>
  );
}
