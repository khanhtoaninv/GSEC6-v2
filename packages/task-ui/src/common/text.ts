// Đọc chữ Task Form: lấy theo khóa, điền biến {tên}.
import { fillText } from '@gsec/content';

export type Texts = Record<string, string>;

export function tx(texts: Texts, key: string, vars: Record<string, string | number> = {}): string {
  return fillText(texts[key] ?? key, vars);
}

export function numParam(params: Record<string, unknown>, name: string, fallback: number): number {
  const v = params[name];
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}
