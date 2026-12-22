// Hợp đồng API màn Cấu hình (Spec 13.1 mục 5, 13.1c lớp 1).
import { z } from 'zod';

/** `chat`: câu Coach chung; `parent`: chữ trong tin Zalo. Hai mục này chỉ lưu câu khác mặc định. */
export const SETTING_KEYS = ['services', 'limits', 'chat', 'parent'] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

/** `base`: thời điểm lưu của bản đang mở (null là chưa lưu lần nào); đã đổi ở nơi khác thì API trả 409. */
export const SaveSetting = z.object({
  key: z.enum(SETTING_KEYS),
  base: z.number().int().nullable(),
  value: z.record(z.string(), z.unknown()),
});

interface Section<T> {
  value: T;
  savedAt: number | null;
}
export interface SettingsView {
  services: Section<Record<string, string>>;
  limits: Section<Record<string, number>>;
  chat: Section<Record<string, string>>;
  parent: Section<Record<string, string>>;
  /** Các nguồn chọn được ở bản này. */
  sources: readonly string[];
}
