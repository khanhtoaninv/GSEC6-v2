// Task Form choose-bank: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { Audio, nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/** Chọn · ngân hàng (Spec 8.1): chạm ô trống rồi chọn chữ trong khung. */
export const publicBody = z.object({
  bank: z.array(nonEmpty).min(2),
  /** Số lần mỗi lựa chọn được dùng. */
  reuse: z.number().int().min(1),
  display: z.enum(['table', 'box']).optional(),
  items: z.array(z.object({})).min(1),
  audio: Audio.optional(),
});

export const def: FormDef = {
  id: 'choose.bank',
  name: 'Chọn · ngân hàng',
  base: 'choose',
  flow: 'batch',
  grading: 'key',
  textGroups: ['common', 'finish', 'tag', 'listen', 'script', 'choose'],
  params: { stepMs: 650, nudgeMs: 2600, viFromTry: 2, display: 'box' },
  authoredHints: true,
};
