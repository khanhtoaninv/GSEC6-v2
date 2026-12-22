// Task Form open-ask: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Hint, PhraseGroup, Sim } from '../../common/private';
import { nonEmpty } from '../../common/public';
import { defineForm } from '../../private/formModule';
import { isPlaceholder, requireHints } from '../../private/report';
import { def, publicBody } from './public';

export const fullBody = publicBody.extend({
  fields: z
    .array(
      z.object({
        field: nonEmpty,
        /** Từ khóa nhận diện câu hỏi đúng trường. */
        questionKeywords: PhraseGroup,
        /** Câu hỏi mẫu, hiện là "Example question" khi bỏ cuộc. */
        model: z.string(),
        /** Câu trả lời của AI (bằng chữ, Spec 8.5). */
        answer: z.string(),
        /** Câu hỏi chấp nhận nguyên văn (ngoài cách nhận bằng từ khóa). */
        accept: z.array(nonEmpty).optional(),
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
  unitTexts: (b) => b.fields.map((f) => f.field),
  check(b, r) {
    b.fields.forEach((f, i) => {
      if (isPlaceholder(f.model)) r.block(`body.fields.${i}.model`, `Trường ${i + 1} chưa có câu hỏi mẫu.`);
      if (isPlaceholder(f.answer)) r.block(`body.fields.${i}.answer`, `Trường ${i + 1} chưa có câu trả lời của AI.`);
    });
    requireHints(b.fields, b.h, r, 'body.fields');
  },
});
