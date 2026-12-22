// Task Form short-sentence: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Hint, Sim } from '../../common/private';
import { nonEmpty } from '../../common/public';
import { defineForm } from '../../private/formModule';
import { requireHints } from '../../private/report';
import { def, publicBody } from './public';

export const fullBody = publicBody.extend({
  items: z
    .array(
      z.object({
        /** Mọi cách viết đúng (vị trí trạng từ, "He …" / "Minh …"). */
        accept: z.array(nonEmpty),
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
  unitTexts: (b) => b.items.map((it) => it.accept[0] ?? ''),
  check(b, r) {
    b.items.forEach((it, i) => {
      if (it.accept.length === 0) r.block(`body.items.${i}.accept`, `Câu ${i + 1} chưa có đáp án chấp nhận.`);
    });
    requireHints(b.items, b.h, r, 'body.items');
  },
});
