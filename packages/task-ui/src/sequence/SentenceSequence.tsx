// Sắp xếp · mảnh từ (60163) và Trả lời ngắn · viết câu (60133, 60134, 60174): đọc hoặc gõ cả câu đã viết
// trong sách, từng câu một (Spec 6.2, 8.2, 8.3). Đề nằm ở sách, App không hiện mảnh từ hay câu mẫu.
import type { EntryMode } from '@gsec/ui';
import { FinishCard } from '../common/FinishCard';
import { numParam } from '../common/text';
import type { TaskProps } from '../types';
import { SequenceCard } from './SequenceCard';
import { SpeakType } from './SpeakType';
import { useEntryMode } from './useEntryMode';
import { useSequence } from './useSequence';

type SentenceTask = Extract<TaskProps['task'], { form: 'order.pieces' | 'short.sentence' }>;

export function SentenceSequence({ task, ctx }: TaskProps<SentenceTask>) {
  const { texts, params } = ctx;
  const { unit, items } = task.body;
  const s = useSequence(ctx);
  const entry = useEntryMode(task.form, task.body, ctx);
  const submit = async (answer: string, mode: EntryMode) => {
    if (s.busy) return;
    await s.attempt(() => ctx.api.unit(s.at, answer, mode), { unit: () => ({ answer }) }).catch(s.sendFailed);
  };
  return (
    <div className="t-stack" data-form={task.form}>
      <SequenceCard title={(n) => `${unit} ${n}`} total={items.length} view={s} texts={texts} bookNote>
        <SpeakType
          unit={s.at}
          label={`${unit} ${s.at + 1}`}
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
          onSubmit={(answer, mode) => void submit(answer, mode)}
        />
      </SequenceCard>
      {s.finish && <FinishCard code={task.code} finish={s.finish} texts={texts} onReset={ctx.onReset} />}
    </div>
  );
}
