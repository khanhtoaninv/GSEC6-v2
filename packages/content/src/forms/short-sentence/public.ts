// Task Form short-sentence: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { modeFields, nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/** Trả lời ngắn · viết câu (60133, 60134, 60174; Spec 8.3). */
export const publicBody = z.object({
  unit: nonEmpty,
  ...modeFields,
  items: z.array(z.object({})).min(1),
});

export const def: FormDef = {
  id: 'short.sentence',
  name: 'Trả lời ngắn · viết câu',
  base: 'short',
  flow: 'sequence',
  grading: 'key',
  textGroups: ['common', 'finish', 'tag', 'rec', 'input', 'seq'],
  params: { stepMs: 700, viFromTry: 2, modes: ['speak', 'type'], defaultMode: 'speak' },
  authoredHints: true,
};
