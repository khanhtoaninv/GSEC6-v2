// Kiểu phần riêng của một Task Form.
import type { z } from 'zod';
import type { FormDef } from '../public/formDef';
import type { Report } from './report';

/** Phần riêng của một Task Form: lược đồ đầy đủ, cách lọc công khai, kiểm tra riêng. */
export interface FormModule<B = unknown> {
  def: FormDef;
  fullBody: z.ZodType<B>;
  publicBody: z.ZodType;
  /** Mặc định: lọc bằng lược đồ công khai. Form cần tự điền trường thì khai báo riêng. */
  toPublicBody?: (body: B) => unknown;
  check: (body: B, r: Report) => void;
}

export function defineForm<B>(m: FormModule<B>): FormModule<B> {
  return m;
}
