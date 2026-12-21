// Task Form open-talk: lược đồ công khai và khai báo (chữ, tham số).
import { z } from 'zod';
import { nonEmpty } from '../../common/public';
import type { FormDef } from '../../public/formDef';

/**
 * Nói với AI (Study with AI; Spec 8.5): Question 1 (nói 30–45 giây) và Question 2 (câu hỏi thêm).
 * Card nguồn hiện bài học sinh đã lưu ở mã nguồn, chưa có thì hiện `demoNotes` ("Demo notes", Spec 3.3).
 */
export const publicBody = z.object({
  time: nonEmpty,
  prompt: nonEmpty,
  followUp: nonEmpty,
  sourceStyle: z.enum(['list', 'cards', 'paragraph']),
  sourceTitle: z.string().optional(),
  demoNotes: z.array(z.string()),
});

export const def: FormDef = {
  id: 'open.talk',
  name: 'Nói với AI',
  base: 'open',
  flow: 'sequence',
  grading: 'rubric',
  textGroups: ['common', 'finish', 'tag', 'rec', 'input', 'open', 'talk'],
  params: { stepMs: 800, viFromTry: 2, q2Sec: [5, 15] },
  authoredHints: false,
};
