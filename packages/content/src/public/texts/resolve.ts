// Ghép chữ và tham số theo 3 lớp.
import type { FormDef, Params } from '../formDef';
import { CHAT_TEXTS, FORM_TEXTS, formTextKeys } from './catalog';

/**
 * Ghép 3 lớp (Spec 13.1c): mặc định → Task Form (lớp 2) → từng bài (lớp 3).
 * Câu Coach chung (lớp 1) ghép riêng bằng `resolveChatTexts`.
 * Khóa không thuộc nhóm của form bị bỏ qua (Admin không thêm khóa lạ được).
 */
export interface Layer {
  texts?: Record<string, string> | undefined;
  params?: Record<string, unknown> | undefined;
}

export function resolveFormTexts(
  def: FormDef,
  form?: Layer,
  task?: Layer,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of formTextKeys(def.textGroups)) {
    out[key] = task?.texts?.[key] ?? form?.texts?.[key] ?? FORM_TEXTS[key][0];
  }
  return out;
}

export function resolveParams(def: FormDef, form?: Layer, task?: Layer): Params {
  const out: Record<string, unknown> = {};
  for (const name of Object.keys(def.params)) {
    out[name] =
      task?.params?.[name] ?? form?.params?.[name] ?? (def.params as Record<string, unknown>)[name];
  }
  return out as Params;
}

export function resolveChatTexts(settings?: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, [text]] of Object.entries(CHAT_TEXTS)) {
    out[key] = settings?.[key] ?? text;
  }
  return out;
}
