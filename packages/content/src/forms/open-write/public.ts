// Task Form open-write: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { modeFields, nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/** Viết theo khung (60115, 60135, 60184; Spec 8.5): mỗi khung một card, lưu câu cho mã sau. */
export const publicBody = z.object({
  ...modeFields,
  frames: z.array(z.object({ stem: nonEmpty })).min(1),
});

export const def: FormDef = {
  id: 'open.write',
  name: 'Viết theo khung',
  base: 'open',
  flow: 'sequence',
  grading: 'rubric',
  textGroups: ['common', 'finish', 'tag', 'rec', 'input', 'open', 'write'],
  params: { stepMs: 800, viFromTry: 2, modes: ['speak', 'type'], defaultMode: 'speak' },
  authoredHints: false,
};
