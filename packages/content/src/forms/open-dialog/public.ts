// Task Form open-dialog: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { modeFields, nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/** Hỏi–đáp theo thẻ (60145; Spec 8.5): AI hỏi, học sinh trả lời theo thẻ; Khóa mềm. */
export const publicBody = z.object({
  how: nonEmpty,
  ...modeFields,
  questions: z.array(z.object({ q: nonEmpty, field: nonEmpty })).min(1),
});

export const def: FormDef = {
  id: 'open.dialog',
  name: 'Hỏi–đáp theo thẻ',
  base: 'open',
  flow: 'sequence',
  grading: 'softKey',
  textGroups: ['common', 'finish', 'tag', 'rec', 'input', 'open', 'soft', 'dialog'],
  params: {
    stepMs: 800,
    viFromTry: 2,
    modes: ['speak', 'type'],
    defaultMode: 'speak',
    minWords: 4,
  },
  authoredHints: true,
};
