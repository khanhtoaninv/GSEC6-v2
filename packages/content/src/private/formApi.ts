// Hợp đồng API trang Task Form của Admin (Spec 13.1c).
import { z } from 'zod';
import type { FormId } from '../public/formDef';
import { FormLayer } from './formLayer';

/** Bản đang mở: Task Form đã đổi ở nơi khác thì API trả 409. */
const base = { version: z.number().int().min(0), rev: z.number().int().min(0) };
export const SaveForm = FormLayer.extend(base);
export const PublishForm = z.object(base);

export interface FormRow {
  id: FormId;
  /** Phiên bản mới nhất và nó có phải bản nháp không. */
  version: number;
  draft: boolean;
  liveVersion: number | null;
  /** Số mục khác mặc định ở bản mới nhất. */
  edited: number;
  /** Số bài dùng dạng này (không tính bài đang ẩn) và số bài có ghi đè riêng. */
  tasks: number;
  overridden: number;
}

export interface FormTask {
  id: string;
  code: string;
  title: string;
  status: 'draft' | 'published';
  /** Các mục bài này ghi đè: `texts.<khóa>`, `params.<tên>`. */
  overrides: string[];
}

export interface FormDetail extends FormLayer {
  id: FormId;
  version: number;
  rev: number;
  draft: boolean;
  liveVersion: number | null;
  tasks: FormTask[];
}
