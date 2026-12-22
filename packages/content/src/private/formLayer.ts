// Lớp 2 của chữ và tham số (Spec 13.1c): kiểm phần Admin sửa ở Task Form và Cấu hình, chỉ lưu mục khác mặc định.
import { z } from 'zod';
import { paramsSchemaOf, type FormId } from '../public/formDef';
import { formDef } from '../public/forms';
import { FORM_TEXTS, formTextKeys, textProblems, type TextProblem } from '../public/texts/catalog';
import { resolveParams } from '../public/texts/resolve';
import type { TextEntry } from '../public/texts/types';
import type { Issue } from './report';

export const FormLayer = z.object({ texts: z.record(z.string(), z.string().max(2000)), params: z.record(z.string(), z.unknown()) });
export type FormLayer = z.infer<typeof FormLayer>;

type Texts = Readonly<Record<string, TextEntry>>;
const TEXT_MAX = 600;

function problemText(p: TextProblem): string {
  switch (p.kind) {
    case 'unknownKey':
      return `Khóa chữ "${p.key}" không có ở đây.`;
    case 'missingVar':
      return `Thiếu {${p.name}}: App cần chỗ này để điền giá trị.`;
    case 'unknownVar':
      return `Không có biến {${p.name}} ở câu này.`;
    case 'badTag':
      return `Chỉ dùng được thẻ <b>…</b>, không dùng ${p.tag}.`;
    case 'empty':
      return 'Không để trống.';
  }
}

/** Kiểm các chữ đã sửa so với danh mục mặc định `base`; lỗi ghi ở `texts.<khóa>`. */
export function checkTexts(base: Texts, value: Record<string, string>, max = TEXT_MAX): Issue[] {
  return Object.entries(value).flatMap(([key, text]) => {
    const entry = Object.hasOwn(base, key) ? base[key] : undefined;
    const found: TextProblem[] = entry ? textProblems(key, entry[0], text) : [{ kind: 'unknownKey', key }];
    const messages = found.map(problemText);
    if (text.length > max) messages.push(`Dài quá ${max} ký tự.`);
    return messages.map((message): Issue => ({ level: 'error', path: `texts.${key}`, message }));
  });
}

/** Chỉ giữ chữ khác mặc định: mục không sửa thì luôn theo mặc định của App. */
export const changedTexts = (base: Texts, value: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(value).filter(([key, text]) => {
      const usual = base[key]?.[0];
      return usual !== undefined && usual !== text;
    }),
  );

const textsOf = (id: FormId): Texts => Object.fromEntries(formTextKeys(formDef(id).textGroups).map((k) => [k, FORM_TEXTS[k]]));

/** Chuỗi so sánh không phụ thuộc thứ tự khóa. */
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  return `{${Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${JSON.stringify(k)}:${stable(x)}`).join(',')}}`;
}

/** Bỏ mục trùng mặc định và mục không thuộc Task Form này. */
export function trimLayer(id: FormId, layer: FormLayer): FormLayer {
  const base = formDef(id).params as Record<string, unknown>;
  return {
    texts: changedTexts(textsOf(id), layer.texts),
    params: Object.fromEntries(Object.entries(layer.params).filter(([k, v]) => Object.hasOwn(base, k) && v !== undefined && stable(v) !== stable(base[k]))),
  };
}

export const sameLayer = (id: FormId, a: FormLayer, b: FormLayer): boolean => stable(trimLayer(id, a)) === stable(trimLayer(id, b));

/** Kiểm chữ và tham số của một Task Form trước khi lưu; lỗi ghi ở `texts.<khóa>` hoặc `params.<tên>`. */
export function checkFormLayer(id: FormId, layer: FormLayer): Issue[] {
  const def = formDef(id);
  const issues = checkTexts(textsOf(id), layer.texts);
  const bad = (name: string, message: string) => issues.push({ level: 'error', path: `params.${name}`, message });
  const parsed = paramsSchemaOf(def).safeParse(layer.params);
  if (!parsed.success) {
    const names = parsed.error.issues.flatMap((i) => (i.code === 'unrecognized_keys' ? i.keys : [String(i.path[0])]));
    for (const name of new Set(names)) bad(name, Object.hasOwn(def.params, name) ? 'Giá trị không hợp lệ hoặc ngoài giới hạn.' : `Task Form này không có tham số "${name}".`);
    return issues;
  }
  const p = resolveParams(def, { params: layer.params });
  if (p.modes && p.defaultMode && !p.modes.includes(p.defaultMode)) bad('defaultMode', 'Cách nhập mở sẵn phải nằm trong các cách nhập được phép.');
  if (p.q2Sec && p.q2Sec[0] > p.q2Sec[1]) bad('q2Sec', 'Thời lượng "từ" không được lớn hơn "đến".');
  if (p.pass && stable(Object.keys(p.pass).sort()) !== stable(Object.keys(def.params.pass ?? {}).sort())) bad('pass', 'Cần đủ điểm đạt của mọi loại đơn vị.');
  return issues;
}
