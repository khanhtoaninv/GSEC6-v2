// Task Form order-pieces: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { modeFields, nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/** Sắp xếp · mảnh từ (60163; Spec 8.2): học sinh đọc/gõ câu đã sắp xếp trong sách. */
export const publicBody = z.object({
  unit: nonEmpty,
  ...modeFields,
  items: z.array(z.object({})).min(1),
});

export const def: FormDef = {
  id: 'order.pieces',
  name: 'Sắp xếp · mảnh từ',
  base: 'order',
  flow: 'sequence',
  grading: 'key',
  textGroups: ['common', 'finish', 'tag', 'rec', 'input', 'seq'],
  params: { stepMs: 700, viFromTry: 2, modes: ['speak', 'type'], defaultMode: 'speak' },
  authoredHints: true,
};
