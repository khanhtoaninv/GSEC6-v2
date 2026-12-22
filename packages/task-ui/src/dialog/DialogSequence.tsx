// Hỏi–đáp theo thẻ (60145; Spec 8.5): Coach hỏi trong card (chữ và nút nghe), học sinh trả lời theo thẻ trong sách.
import { Guide, ListenButton } from '@gsec/ui';
import { tx } from '../common/text';
import type { TaskProps } from '../types';
import { SoftSequence } from './SoftSequence';

type DialogTask = Extract<TaskProps['task'], { form: 'open.dialog' }>;

export function DialogSequence({ task, ctx }: TaskProps<DialogTask>) {
  const { how, questions } = task.body;
  const { texts, voice } = ctx;
  const q = (i: number) => questions[i]?.q ?? '';
  return (
    <SoftSequence
      ctx={ctx}
      config={{
        form: task.form,
        code: task.code,
        body: task.body,
        total: questions.length,
        keys: { speak: 'dialog.help', type: 'dialog.help', placeholder: 'dialog.placeholder' },
        text: { title: 'dialog.title', ok: 'dialog.ok', short: 'dialog.badShort', example: 'dialog.example' },
        turns: (i, mine) => [{ who: 'coach', text: q(i) }, mine],
        prompt: (i, fixing, active) => (
          <>
            {i === 0 && !fixing && <Guide text={how} />}
            <div className="t-question">
              {voice && <ListenButton voice={voice} text={q(i)} paused={!active} />}
              <p>{q(i)}</p>
            </div>
          </>
        ),
        cue: (i) => <Guide text={tx(texts, 'dialog.cue', { field: questions[i]?.field ?? '' })} />,
      }}
    />
  );
}
