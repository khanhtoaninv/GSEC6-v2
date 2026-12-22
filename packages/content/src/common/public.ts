import { z } from 'zod';

/**
 * Mảnh lược đồ dùng chung, phần CÔNG KHAI (được gửi xuống máy học sinh).
 * Không đặt đáp án, gợi ý, lời sửa hay dữ liệu giả lập ở đây.
 */

/** Ô chữ bắt buộc của bài mới chưa nhập ghi "…" (Spec 13.1c); lưu nháp được, chặn xuất bản. */
export const PLACEHOLDER = '…';

export const text = z.string();
export const nonEmpty = z.string().min(1);

export const InputMode = z.enum(['speak', 'type']);
export type InputMode = z.infer<typeof InputMode>;

/** Cách nhập riêng của bài; trống thì theo Task Form. */
export const modeFields = {
  modes: z.array(InputMode).min(1).optional(),
  defaultMode: InputMode.optional(),
};

/**
 * Một đoạn của audio bài nghe (Spec 5.4): nhãn và mốc thời gian. Chữ của đoạn (script) thuộc
 * phần riêng vì đủ để suy ra đáp án; máy chủ chỉ trả script ở card kết thúc.
 */
export const AudioSegment = z.object({
  label: nonEmpty,
  start: z.number().min(0),
  end: z.number().min(0),
});

export const Audio = z.object({
  /** Đường dẫn tệp trên R2; chưa có thì App phát audio giả lập. */
  file: z.string().optional(),
  segments: z.array(AudioSegment),
});
export type Audio = z.infer<typeof Audio>;

export const Intro = z.object({
  heading: nonEmpty,
  body: nonEmpty,
});

/** Liên kết dữ liệu giữa hai mã (Spec 3.3). Trong tệp nội dung ghi mã 5 số; trong D1 trỏ task.id. */
export const Link = z
  .object({
    saveFor: z.string().optional(),
    from: z.string().optional(),
  })
  .strict();

/** Ghi đè lớp 3 (theo bài) lên chữ và tham số của Task Form (Spec 13.1c). */
export const Overrides = z
  .object({
    texts: z.record(z.string(), z.string()).optional(),
    params: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
