// Task Form choose-bank: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Hint, PrivateAudio, Sim } from '../../common/private';
import { defineForm } from '../../private/formModule';
import { isPlaceholder, requireHints, requireSameLength } from '../../private/report';
import { def, publicBody } from './public';

export const fullBody = publicBody.extend({
  items: z.array(z.object({ key: z.string(), h: Hint.optional() })).min(1),
  h: Hint.optional(),
  fullLines: z.array(z.string()),
  audio: PrivateAudio.optional(),
  sim: Sim.optional(),
});

export default defineForm({
  def,
  publicBody,
  fullBody,
  unitTexts: (b) => b.fullLines,
  check(b, r) {
    const used = new Map<string, number>();
    b.items.forEach((it, i) => {
      if (isPlaceholder(it.key)) {
        r.block(`body.items.${i}.key`, `Câu ${i + 1} chưa có đáp án.`);
        return;
      }
      if (!b.bank.includes(it.key)) {
        r.error(`body.items.${i}.key`, `Đáp án câu ${i + 1} "${it.key}" không có trong ngân hàng.`);
      }
      used.set(it.key, (used.get(it.key) ?? 0) + 1);
    });
    for (const [word, n] of used) {
      if (n > b.reuse) r.error('body.reuse', `"${word}" là đáp án của ${n} câu, vượt số lần dùng ${b.reuse}.`);
    }
    requireSameLength(b.fullLines, b.items.length, r, 'body.fullLines', 'Câu đầy đủ');
    requireHints(b.items, b.h, r, 'body.items');
  },
});
