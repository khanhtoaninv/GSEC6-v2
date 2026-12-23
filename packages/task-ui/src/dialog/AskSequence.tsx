// Học sinh hỏi Coach (60146; Spec 8.5): câu hỏi đạt thì Coach trả lời bằng chữ, học sinh ghi vào sách rồi bấm Next question.
import { Button, Guide } from '@gsec/ui';
import { tx } from '../common/text';
import type { TaskProps } from '../types';
import { SoftSequence } from './SoftSequence';

type AskTask = Extract<TaskProps['task'], { form: 'open.ask' }>;

export function AskSequence({ task, ctx }: TaskProps<AskTask>) {
  const { fields } = task.body;
  const { texts } = ctx;
  return (
    <SoftSequence
      ctx={ctx}
      config={{
        form: task.form,
        code: task.code,
        body: task.body,
        total: fields.length,
        keys: { speak: 'ask.help', type: 'ask.help', placeholder: 'ask.placeholder' },
        text: { title: 'ask.title', ok: 'ask.ok', short: 'ask.help', example: 'ask.example' },
        turns: (_, mine, d) => [mine, { who: 'coach', text: d.reply ?? '' }],
        prompt: (i, fixing) => <Guide text={tx(texts, fixing ? 'ask.cue' : 'ask.prompt', { field: fields[i]?.field ?? '' })} />,
        after: (last, next) => {
          const btn = tx(texts, last ? 'open.finish' : 'ask.next');
          return (
            <>
              <Guide text={tx(texts, 'open.writeIt', { btn: `<b>${btn}</b>` })} />
              <div className="g-actions">
                <Button surface="phone" tier="main" variant="pri" onClick={next}>
                  {btn}
                </Button>
              </div>
            </>
          );
        },
      }}
    />
  );
}
