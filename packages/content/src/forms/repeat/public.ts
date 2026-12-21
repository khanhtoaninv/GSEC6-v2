// Task Form repeat: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { Audio, nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/**
 * Nói theo mẫu (60124–60126; Spec 8.4). Chữ luyện đọc KHÔNG gửi trước (Spec 3.4):
 * card chỉ ghi "Read word 3 from your book."; chữ hiện ở phần kết quả.
 */
export const publicBody = z.object({
  unitName: z.enum(['Word', 'Sentence', 'Line']),
  focusLabel: nonEmpty,
  units: z.array(z.object({})).min(1),
  audio: Audio.optional(),
});

export const def: FormDef = {
  id: 'repeat',
  name: 'Nói theo mẫu',
  base: 'repeat',
  flow: 'sequence',
  grading: 'scale',
  textGroups: ['common', 'finish', 'tag', 'listen', 'rec', 'repeat'],
  params: { stepMs: 900, viFromTry: 2, pass: { Word: 70, Sentence: 70, Line: 65, default: 70 } },
  authoredHints: false,
};
