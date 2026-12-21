// Task Form open-ask: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { modeFields, nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/**
 * Học sinh hỏi AI (60146; Spec 8.5): chấm câu hỏi (từ để hỏi, ≥ 4 từ, đúng từ khóa của trường);
 * AI trả lời bằng chữ từ thư viện `answer`. Khóa mềm.
 */
export const publicBody = z.object({
  ...modeFields,
  fields: z.array(z.object({ field: nonEmpty })).min(1),
});

export const def: FormDef = {
  id: 'open.ask',
  name: 'Học sinh hỏi AI',
  base: 'open',
  flow: 'sequence',
  grading: 'softKey',
  textGroups: ['common', 'finish', 'tag', 'rec', 'input', 'open', 'soft', 'ask'],
  params: {
    stepMs: 800,
    viFromTry: 2,
    modes: ['speak', 'type'],
    defaultMode: 'speak',
    minWords: 4,
  },
  authoredHints: true,
};
