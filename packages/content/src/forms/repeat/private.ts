// Task Form repeat: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { nonEmpty } from '../../common/public';
import { defineForm } from '../../private/formModule';
import { isPlaceholder } from '../../private/report';
import { def, publicBody } from './public';

export const fullBody = publicBody.extend({
  units: z
    .array(
      z.object({
        text: z.string(),
        /** Từ trọng tâm trong đơn vị. */
        focus: z.array(z.string()),
        /** Dòng tiếng Việt cho gợi ý bậc 3. */
        vi: z.string().optional(),
        /** Dữ liệu chấm giả lập: điểm, từ yếu, mẹo. */
        sim: z
          .object({
            score: z.number().int().min(0).max(100).optional(),
            weak: z.array(z.string()).optional(),
            tip: z.string().optional(),
          })
          .optional(),
      }),
    )
    .min(1),
  /** Nhóm âm: âm → danh sách từ (Spec 13.1b). */
  sounds: z.record(z.string(), z.array(nonEmpty)),
  /** Mẹo theo từng từ yếu: từ → mẹo (gợi ý bậc 1). */
  tips: z.record(z.string(), z.string()),
});

export default defineForm({
  def,
  publicBody,
  fullBody,
  check(b, r) {
    b.units.forEach((u, i) => {
      if (isPlaceholder(u.text)) r.block(`body.units.${i}.text`, `Đơn vị ${i + 1} chưa có chữ để đọc.`);
    });
    if (b.audio) {
      if (b.audio.segments.length !== b.units.length) {
        r.block('body.audio.segments', `Audio mẫu có ${b.audio.segments.length} đoạn, bài có ${b.units.length} đơn vị.`);
      }
      if (b.audio.segments.some((s) => s.script !== undefined && s.script !== '')) {
        r.error('body.audio.segments', 'Audio mẫu của Nói theo mẫu không được có script (chữ luyện đọc không hiện trước, Spec 3.4).');
      }
    }
  },
});
