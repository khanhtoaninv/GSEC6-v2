// Đoạn văn có checklist (60165; Spec 8.5): dải tiêu chí thay thanh câu, số từ chỉ nhắc, không tính là chưa đạt.
import { AttemptApi } from '@gsec/content';
import { CriteriaStrip, Guide, ReviewPanel, countWords } from '@gsec/ui';
import { Tag } from '../common/Tag';
import { numParam, tx } from '../common/text';
import { SpeakType } from '../sequence/SpeakType';
import { useEntryMode } from '../sequence/useEntryMode';
import type { TaskProps } from '../types';
import { RubricSequence } from './RubricSequence';

type ParaTask = Extract<TaskProps['task'], { form: 'open.para' }>;

export function ParaSequence({ task, ctx }: TaskProps<ParaTask>) {
  const { texts, params } = ctx;
  const { cardTitle, help, words, criteria } = task.body;
  const entry = useEntryMode(task.form, task.body, ctx);
  return (
    <RubricSequence
      ctx={ctx}
      config={{
        form: task.form,
        code: task.code,
        total: 1,
        title: () => cardTitle,
        text: { ok: 'para.ok', bad: 'para.bad', exit: 'para.exit' },
        cue: () => tx(texts, 'para.cue'),
        prompt: (_, fixing) => !fixing && <Guide text={help} />,
        strip: (met) => <CriteriaStrip items={criteria.map((c, i) => ({ text: c.short, met: met?.[i] ?? null }))} labels={{ met: 'done', missing: 'missing' }} />,
        review: (d) => <ReviewPanel rows={[{ label: <Tag label={d.label} texts={texts} />, value: d.answer }]} />,
        entry: (p) => (
          <SpeakType
            {...p}
            {...entry}
            keys={{ placeholder: 'para.placeholder' }}
            area={{ maxChars: AttemptApi.TEXT_MAX.long, count: (t) => tx(texts, 'para.words', { n: countWords(t), min: words.min, max: words.max }) }}
            label={cardTitle}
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
