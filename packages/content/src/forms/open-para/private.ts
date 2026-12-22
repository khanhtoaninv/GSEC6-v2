// Task Form open-para: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Correction, PhraseGroup, Sim } from '../../common/private';
import { nonEmpty } from '../../common/public';
import { defineForm } from '../../private/formModule';
import { def, publicBody } from './public';

export const fullBody = publicBody.extend({
  criteria: z
    .array(
      z.object({
        short: nonEmpty,
        label: nonEmpty,
        /** Đạt tiêu chí khi đoạn văn chứa một cụm của mỗi nhóm. */
        keywords: z.array(PhraseGroup),
        example: z.string().optional(),
        message: z.string().optional(),
        correction: Correction.optional(),
      }),
    )
    .min(1),
  sim: Sim.optional(),
});

export default defineForm({
  def,
  publicBody,
  fullBody,
  unitTexts: (b) => [b.cardTitle],
  check(b, r) {
    if (b.words.min > b.words.max) r.error('body.words', 'Số từ tối thiểu lớn hơn số từ tối đa.');
    b.criteria.forEach((c, i) => {
      if (c.keywords.length === 0) r.block(`body.criteria.${i}.keywords`, `Tiêu chí ${i + 1} chưa có từ khóa.`);
    });
  },
});
