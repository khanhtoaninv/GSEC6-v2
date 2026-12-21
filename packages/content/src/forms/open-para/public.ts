// Task Form open-para: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { modeFields, nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/** Đoạn văn có checklist (60165; Spec 8.5): dải tiêu chí ✓/•, số từ chỉ nhắc. */
export const publicBody = z.object({
  cardTitle: nonEmpty,
  help: z.string(),
  words: z.object({ min: z.number().int().min(1), max: z.number().int().min(1) }),
  ...modeFields,
  criteria: z.array(z.object({ short: nonEmpty, label: nonEmpty })).min(1),
});

export const def: FormDef = {
  id: 'open.para',
  name: 'Đoạn văn có checklist',
  base: 'open',
  flow: 'sequence',
  grading: 'rubric',
  textGroups: ['common', 'finish', 'tag', 'rec', 'input', 'open', 'para'],
  params: { stepMs: 800, viFromTry: 2, modes: ['speak', 'type'], defaultMode: 'speak' },
  authoredHints: false,
};
