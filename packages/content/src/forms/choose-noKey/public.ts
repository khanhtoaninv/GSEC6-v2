// Task Form choose-noKey: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/** Chọn không khóa (Think & Act, 60186; Spec 8.1): chỉ ghi nhận lựa chọn. */
export const publicBody = z.object({
  options: z.array(nonEmpty).min(2),
  allowOther: z.boolean(),
});

export const def: FormDef = {
  id: 'choose.noKey',
  name: 'Chọn không khóa',
  base: 'choose',
  flow: 'batch',
  grading: 'none',
  textGroups: ['common', 'finish', 'tag', 'noKey'],
  params: {},
  authoredHints: false,
};
