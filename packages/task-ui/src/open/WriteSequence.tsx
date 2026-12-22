// Viết theo khung (60115, 60135, 60184; Spec 8.5): mỗi khung một câu đã viết trong sách, đọc hoặc gõ lại; câu được lưu cho mã sau.
import { numParam, tx } from '../common/text';
import { SpeakType } from '../sequence/SpeakType';
import { useEntryMode } from '../sequence/useEntryMode';
import type { TaskProps } from '../types';
import { RubricSequence } from './RubricSequence';

type WriteTask = Extract<TaskProps['task'], { form: 'open.write' }>;

export function WriteSequence({ task, ctx }: TaskProps<WriteTask>) {
  const { texts, params } = ctx;
  const { frames } = task.body;
  const entry = useEntryMode(task.form, task.body, ctx);
  const title = (n: number) => tx(texts, 'write.title', { n });
  return (
    <RubricSequence
      ctx={ctx}
      config={{
        form: task.form,
        code: task.code,
        total: frames.length,
        title,
        text: { ok: 'write.ok', bad: 'write.bad', exit: 'write.exit' },
        cue: () => tx(texts, 'write.cue'),
        prompt: (i) => <p className="t-frame">{frames[i]?.stem}</p>,
        entry: (p) => (
          <SpeakType
            {...p}
            {...entry}
            keys={{ speak: 'write.helpSpeak', type: 'write.helpType', placeholder: 'write.placeholder' }}
            label={title(p.unit + 1)}
            recorder={ctx.recorder}
            transcribe={ctx.api.transcribe}
            clock={ctx.clock}
            nudgeMs={numParam(params, 'nudgeMs', 2600)}
            texts={texts}
            onActivity={ctx.onActivity}
          />
        ),
      }}
    />
  );
}
