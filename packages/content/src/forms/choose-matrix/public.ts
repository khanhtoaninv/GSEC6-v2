// Task Form choose-matrix: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { Audio, nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/** Chọn · ma trận (Spec 8.1): hàng = câu, cột = a/b/c hoặc T/F. */
export const publicBody = z.object({
  labels: z.array(nonEmpty).min(2),
  labelSub: z.array(z.string()).optional(),
  display: z.enum(['table', 'box']).optional(),
  items: z.array(z.object({})).min(1),
  audio: Audio.optional(),
});

export const def: FormDef = {
  id: 'choose.matrix',
  name: 'Chọn · ma trận',
  base: 'choose',
  flow: 'batch',
  grading: 'key',
  textGroups: ['common', 'finish', 'tag', 'listen', 'script', 'choose'],
  params: { stepMs: 650, nudgeMs: 2600, viFromTry: 2, display: 'table' },
  authoredHints: true,
};
