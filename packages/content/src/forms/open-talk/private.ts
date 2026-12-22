// Task Form open-talk: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Sim } from '../../common/private';
import { nonEmpty } from '../../common/public';
import { defineForm } from '../../private/formModule';
import { def, publicBody } from './public';

export const fullBody = publicBody.extend({
  /** Tiêu chí cho AI (Spec 8.5: ý chính · ngôn ngữ · phát âm · trả lời câu hỏi thêm). Không hiện điểm. */
  rubric: z.array(z.object({ criterion: nonEmpty, max: z.number().int().min(1).optional() })),
  aiInstructions: z.string().optional(),
  sim: Sim.optional(),
});

export default defineForm({
  def,
  publicBody,
  fullBody,
  unitTexts: (b) => [b.prompt, b.followUp],
  check(b, r) {
    if (b.rubric.length === 0) r.block('body.rubric', 'Chưa có tiêu chí nào cho AI.');
  },
});
