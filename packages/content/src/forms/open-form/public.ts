// Task Form open-form: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/** Biểu mẫu thẻ (60154, 60175; Spec 8.5): mỗi dòng một ô, dòng lựa chọn là hàng nút, nộp một lần. */
export const publicField = z.object({
  label: nonEmpty,
  kind: z.enum(['text', 'choice']),
  choices: z.array(nonEmpty).optional(),
  /** Số mục yêu cầu trong dòng (60175: 3). */
  count: z.number().int().min(1).max(9).optional(),
});

export const publicBody = z.object({
  cardTitle: nonEmpty,
  help: z.string(),
  fields: z.array(publicField).min(1),
});

export const def: FormDef = {
  id: 'open.form',
  name: 'Biểu mẫu thẻ',
  base: 'open',
  flow: 'batch',
  grading: 'rubric',
  textGroups: ['common', 'finish', 'tag', 'rec', 'input', 'open', 'form'],
  params: { stepMs: 650, nudgeMs: 2600, viFromTry: 2 },
  authoredHints: false,
};
