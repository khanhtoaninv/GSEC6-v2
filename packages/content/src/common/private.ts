import { z } from 'zod';
import { Audio, AudioSegment, nonEmpty } from './public';

/**
 * Mảnh lược đồ dùng chung, phần RIÊNG (chỉ ở máy chủ và Admin).
 * Gợi ý được máy chủ trả về từng bậc khi học sinh sửa lỗi (Kế hoạch v1 2.4), nên cũng là phần riêng.
 */

/** Audio kèm script từng đoạn (chỉ máy chủ và Admin; App nhận script ở card kết thúc). */
export const PrivateAudio = Audio.extend({
  segments: z.array(AudioSegment.extend({ script: z.string().optional() })),
});
export type PrivateAudio = z.infer<typeof PrivateAudio>;

/** Gợi ý 3 bậc: [tiếng Anh, tiếng Anh sâu hơn, tiếng Việt] (Spec 7.2). Bản nháp có thể thiếu bậc. */
export const Hint = z.array(z.string()).max(3);
export type Hint = z.infer<typeof Hint>;

export const CorrectionStatus = z.enum(['ai_draft', 'approved', 'edited']);

/** Lời sửa EN/VI có trạng thái; còn `ai_draft` thì không xuất bản được (Spec 13.1b). */
export const Correction = z.object({
  en: z.string(),
  vi: z.string(),
  status: CorrectionStatus,
});
export type Correction = z.infer<typeof Correction>;

/** Nhóm cụm từ (chip): đạt khi câu chứa ít nhất một cụm trong nhóm. */
export const PhraseGroup = z.array(nonEmpty).min(1);

/** Dữ liệu cho adapter giả lập (Spec 13.1c, `sim`); không gửi cho học sinh. */
export const Sim = z.record(z.string(), z.unknown());

export const SourceRef = z
  .object({
    page: z.number().int().positive().optional(),
    task: z.string().optional(),
    itemCount: z.number().int().positive().optional(),
  })
  .strict();

export const Provisional = z
  .object({
    flag: z.boolean(),
    notes: z.array(z.string()),
  })
  .strict();
