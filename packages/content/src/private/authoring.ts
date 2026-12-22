// Hợp đồng API soạn bài của Admin (Spec 13.1b, 13.1c): dùng chung cho API và console, có đáp án nên thuộc phần riêng.
import { z } from 'zod';
import { FirstRequest, KeepRequest, RepairRequest, SaveRequest, UnitRequest } from '../public/api/attempt';
import { FormLayer } from './formLayer';
import type { Issue } from './report';
import type { TaskDoc } from './task';

const code = z.string().regex(/^\d{5}$/);
const grade = z.number().int().min(6).max(9);
const unit = z.number().int().min(1).max(99);
/** Task được kiểm bằng `checkTask`, để trả đủ lỗi kèm đường dẫn. */
const doc = z.record(z.string(), z.unknown());

export const CreateTask = z.object({ doc });
/** `base`: thời điểm sửa của bản đang mở; bài đã đổi từ lúc đó thì API trả 409. */
export const SaveDraft = z.object({ base: z.number().int(), doc });
export const ChangeCode = z.object({ code });
export const UnitInfo = z.object({ grade, unit, name: z.string().trim().max(120), aiNotes: z.string().trim().max(4000) });
export const LessonInfo = z.object({ grade, unit, lesson: z.number().int().min(1).max(9), title: z.string().trim().max(120) });

const phrase = z.string().max(200);
export const TryPhrases = z.object({ text: z.string().max(1200), groups: z.array(z.array(phrase).max(60)).max(120) });
/** Cụm khớp đầu tiên của từng nhóm; null là nhóm không khớp. */
export interface TryResult {
  hits: (string | null)[];
}

const short = z.string().max(300);
export const SuggestCorrections = z.object({
  items: z.array(z.object({ prompt: short, expect: z.array(z.object({ label: short, phrases: z.array(short).max(60) })).max(12) })).min(1).max(30),
});
export interface Suggested {
  corrections: { en: string; vi: string }[];
}

/** Một bước xem trước. `state` là trạng thái chấm do API trả ở bước trước, console gửi lại nguyên văn. */
export const PreviewStep = z.discriminatedUnion('do', [
  z.object({ do: z.literal('open') }),
  FirstRequest.extend({ do: z.literal('first') }),
  RepairRequest.extend({ do: z.literal('repair') }),
  UnitRequest.extend({ do: z.literal('unit') }),
  KeepRequest.extend({ do: z.literal('keep') }),
  SaveRequest.extend({ do: z.literal('save') }),
  z.object({ do: z.literal('read'), item: z.number().int().min(0).max(59) }),
]);
export type PreviewStep = z.input<typeof PreviewStep>;
/** `layer`: chữ và tham số Task Form đang soạn, để xem trước khi xuất bản; bỏ trống thì dùng bản đang chạy. */
export const PreviewRequest = z.object({ doc, state: z.unknown(), step: PreviewStep, layer: FormLayer.optional() });
export interface PreviewResponse {
  state: unknown;
  /** `open`: `OpenTask`; bước khác: đúng phản hồi của route lượt làm cùng tên. */
  reply: unknown;
}

export interface TaskRow {
  id: string;
  code: string;
  title: string;
  formId: string;
  status: 'draft' | 'published';
  archived: boolean;
  optional: boolean;
  /** Phiên bản mới nhất và nó có phải bản chưa xuất bản không. */
  version: number;
  draft: boolean;
  provisional: boolean;
  /** Mã nguồn đã đổi, card nguồn của bài này cần xem lại (Spec 13.1a). */
  needsReview: boolean;
  issues: Issue[];
}
export interface Library {
  tasks: TaskRow[];
  units: { grade: number; unit: number; name: string | null; aiNotes: string | null }[];
  lessons: { grade: number; unit: number; lesson: number; title: string }[];
}

/** Mã ở đầu kia của liên kết. */
export interface Partner {
  /** `target`: bài này lưu cho mã đó; `source`: bài này lấy từ mã đó. */
  role: 'target' | 'source';
  id: string;
  code: string;
  title: string;
  status: 'draft' | 'published';
  version: number;
  draft: boolean;
  needsReview: boolean;
  /** Mã kia cũng khai liên kết về bài này. */
  linksBack: boolean;
}
export interface TaskDetail {
  id: string;
  status: 'draft' | 'published';
  archived: boolean;
  updatedAt: number;
  version: number;
  draft: boolean;
  /** Phiên bản học sinh đang nhận; null khi chưa từng xuất bản. */
  liveVersion: number | null;
  needsReview: boolean;
  /** Môi trường đang chạy, để kiểm trước khi xuất bản đúng như API. */
  target: 'dev' | 'staging' | 'production';
  doc: TaskDoc;
  /** Chữ và tham số của Task Form (mặc định + lớp 2), chưa tính phần ghi đè của bài. */
  texts: Record<string, string>;
  params: Record<string, unknown>;
  partners: Partner[];
}

/** Tệp audio của bài nghe (T7): MP3, M4A hoặc WAV. */
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
