// Task Form choose-matrix: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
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
    b.items.forEach((it, i) => {
      if (isPlaceholder(it.key)) r.block(`body.items.${i}.key`, `Câu ${i + 1} chưa có đáp án.`);
      else if (!b.labels.includes(it.key)) {
        r.error(`body.items.${i}.key`, `Đáp án câu ${i + 1} "${it.key}" không có trong nhãn cột.`);
      }
    });
    if (b.labelSub && b.labelSub.length !== b.labels.length) {
      r.error('body.labelSub', 'Số nhãn phụ phải bằng số nhãn cột.');
    }
    requireSameLength(b.fullLines, b.items.length, r, 'body.fullLines', 'Câu đầy đủ');
    requireHints(b.items, b.h, r, 'body.items');
  },
});
