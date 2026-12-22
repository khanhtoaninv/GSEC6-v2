// Danh mục chữ: tra, kiểm và điền biến.
import { CHAT_TEXTS } from './chatTexts';
import { FORM_TEXTS } from './formTexts';
import { TEXT_GROUPS } from './groups';

export type TextGroup = keyof typeof TEXT_GROUPS;
export type FormTextKey = keyof typeof FORM_TEXTS;
export type ChatTextKey = keyof typeof CHAT_TEXTS;

export { CHAT_TEXTS, FORM_TEXTS, TEXT_GROUPS };

const VAR_RE = /\{(\w+)\}/g;
/** Thẻ HTML duy nhất được phép trong chữ (Spec 13.1c): `<b>` và `</b>`. */
const TAG_RE = /<\/?([a-zA-Z][\w-]*)[^>]*>/g;

/** Các biến `{…}` có trong một mẫu chữ, đã sắp xếp, không trùng. */
export function varsOf(template: string): string[] {
  return [...new Set([...template.matchAll(VAR_RE)].map((m) => m[1] as string))].sort();
}

export function groupOf(key: string): string {
  return key.slice(0, key.indexOf('.'));
}

/** Mọi khóa chữ thuộc các nhóm của một Task Form. */
export function formTextKeys(groups: readonly TextGroup[]): FormTextKey[] {
  const set = new Set<string>(groups);
  return (Object.keys(FORM_TEXTS) as FormTextKey[]).filter((k) => set.has(groupOf(k)));
}

export function defaultText(key: string): string | undefined {
  const entry =
    (FORM_TEXTS as Record<string, readonly [string, string]>)[key] ??
    (CHAT_TEXTS as Record<string, readonly [string, string]>)[key];
  return entry?.[0];
}

export type TextProblem =
  | { kind: 'unknownKey'; key: string }
  | { kind: 'missingVar'; key: string; name: string }
  | { kind: 'unknownVar'; key: string; name: string }
  | { kind: 'badTag'; key: string; tag: string }
  | { kind: 'empty'; key: string };

/** Kiểm một chữ Admin sửa theo khóa trong danh mục. */
export function validateText(key: string, value: string): TextProblem[] {
  const base = defaultText(key);
  return base === undefined ? [{ kind: 'unknownKey', key }] : textProblems(key, base, value);
}

/** So với chữ mặc định `base`: giữ đủ biến, không thêm biến lạ, chỉ dùng thẻ `<b>`, không để trống. */
export function textProblems(key: string, base: string, value: string): TextProblem[] {
  const problems: TextProblem[] = [];
  if (value.trim() === '') problems.push({ kind: 'empty', key });
  const want = varsOf(base);
  const have = varsOf(value);
  for (const name of want) {
    if (!have.includes(name)) problems.push({ kind: 'missingVar', key, name });
  }
  for (const name of have) {
    if (!want.includes(name)) problems.push({ kind: 'unknownVar', key, name });
  }
  for (const m of value.matchAll(TAG_RE)) {
    const tag = (m[1] as string).toLowerCase();
    if (tag !== 'b' || m[0].length > (m[0].startsWith('</') ? 4 : 3)) {
      problems.push({ kind: 'badTag', key, tag: m[0] });
    }
  }
  return problems;
}

/** Điền biến vào mẫu chữ; biến không có giá trị thì giữ nguyên `{tên}` để dễ thấy lỗi. */
export function fillText(template: string, vars: Record<string, string | number>): string {
  return template.replace(VAR_RE, (whole, name: string) =>
    name in vars ? String(vars[name]) : whole,
  );
}
