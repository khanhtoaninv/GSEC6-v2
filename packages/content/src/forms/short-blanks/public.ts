// Task Form short-blanks: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import type { FormDef } from '../../public/formDef';

/** Trả lời ngắn · điền chỗ trống (60131; Spec 8.3): ô gõ ngắn, 1–2 chỗ mỗi câu. */
export const publicBody = z.object({
  items: z.array(z.object({ blanks: z.number().int().min(1).max(4) })).min(1),
});

export const def: FormDef = {
  id: 'short.blanks',
  name: 'Trả lời ngắn · điền chỗ trống',
  base: 'short',
  flow: 'batch',
  grading: 'key',
  textGroups: ['common', 'finish', 'tag', 'blanks'],
  params: { stepMs: 650, nudgeMs: 2600, viFromTry: 2 },
  authoredHints: true,
};
