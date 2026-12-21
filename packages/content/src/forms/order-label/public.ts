// Task Form order-label: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/** Sắp xếp · theo nhãn (Spec 8.2): nhiều dãy, mỗi dãy một hàng ô số. */
export const publicGroup = z.object({
  name: z.string().optional(),
  labels: z.array(nonEmpty).min(2),
  fixedFirst: z.boolean().optional(),
  /** Nhãn câu đầu cố định; máy chủ tự điền khi gửi App (câu này in sẵn trong sách). */
  fixedLabel: z.string().optional(),
});

export const publicBody = z.object({
  groups: z.array(publicGroup).min(1),
});

export const def: FormDef = {
  id: 'order.label',
  name: 'Sắp xếp · theo nhãn',
  base: 'order',
  flow: 'batch',
  grading: 'key',
  textGroups: ['common', 'finish', 'tag', 'order'],
  params: { stepMs: 650, nudgeMs: 2600, viFromTry: 2 },
  authoredHints: true,
};
