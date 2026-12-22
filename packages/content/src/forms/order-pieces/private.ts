// Task Form order-pieces: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Hint, Sim } from '../../common/private';
import { nonEmpty } from '../../common/public';
import { defineForm } from '../../private/formModule';
import { isPlaceholder, requireHints } from '../../private/report';
import { def, publicBody } from './public';

export const fullBody = publicBody.extend({
  items: z
    .array(
      z.object({
        key: z.string(),
        pieces: z.array(nonEmpty).min(2),
        /** Cách sắp xếp khác vẫn đúng. */
        accept: z.array(nonEmpty).optional(),
        why: z.string().optional(),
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
  unitTexts: (b) => b.items.map((it) => it.key),
  check(b, r) {
    b.items.forEach((it, i) => {
      if (isPlaceholder(it.key)) r.block(`body.items.${i}.key`, `Câu ${i + 1} chưa có câu đúng.`);
    });
    requireHints(b.items, b.h, r, 'body.items');
  },
});
