// Task Form short-blanks: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Hint, Sim } from '../../common/private';
import { nonEmpty } from '../../common/public';
import { defineForm } from '../../private/formModule';
import { requireHints, requireSameLength } from '../../private/report';
import { def, publicBody } from './public';

export const fullBody = publicBody.extend({
  items: z
    .array(
      z.object({
        blanks: z.number().int().min(1).max(4),
        /** Mỗi chỗ trống một danh sách đáp án chấp nhận ("don't study" = "do not study"). */
        accept: z.array(z.array(nonEmpty)),
        h: Hint.optional(),
      }),
    )
    .min(1),
  h: Hint.optional(),
  fullLines: z.array(z.string()),
  sim: Sim.optional(),
});

export default defineForm({
  def,
  publicBody,
  fullBody,
  unitTexts: (b) => b.fullLines,
  check(b, r) {
    b.items.forEach((it, i) => {
      if (it.accept.length !== it.blanks) {
        r.error(`body.items.${i}.accept`, `Câu ${i + 1}: có ${it.blanks} chỗ trống nhưng ${it.accept.length} nhóm đáp án.`);
      }
      it.accept.forEach((list, k) => {
        if (list.length === 0) r.block(`body.items.${i}.accept.${k}`, `Câu ${i + 1}, chỗ ${k + 1} chưa có đáp án.`);
      });
    });
    requireSameLength(b.fullLines, b.items.length, r, 'body.fullLines', 'Câu đầy đủ');
    requireHints(b.items, b.h, r, 'body.items');
  },
});
