// Task Form open-dialog: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Hint, PhraseGroup, Sim } from '../../common/private';
import { nonEmpty } from '../../common/public';
import { defineForm } from '../../private/formModule';
import { isPlaceholder, requireHints } from '../../private/report';
import { def, publicBody } from './public';

export const fullBody = publicBody.extend({
  questions: z
    .array(
      z.object({
        q: nonEmpty,
        field: nonEmpty,
        /** Từ khóa chấp nhận: câu trả lời phải chứa ít nhất một cụm. */
        keywords: PhraseGroup,
        /** Câu mẫu, hiện là "Example answer" khi học sinh bỏ cuộc. */
        model: z.string(),
        h: Hint.optional(),
        sim: Sim.optional(),
      }),
    )
    .min(1),
  h: Hint.optional(),
});

export default defineForm({
  def,
  publicBody,
  fullBody,
  unitTexts: (b) => b.questions.map((q) => q.q),
  check(b, r) {
    b.questions.forEach((q, i) => {
      if (isPlaceholder(q.model)) r.block(`body.questions.${i}.model`, `Câu hỏi ${i + 1} chưa có câu mẫu.`);
    });
    requireHints(b.questions, b.h, r, 'body.questions');
  },
});
