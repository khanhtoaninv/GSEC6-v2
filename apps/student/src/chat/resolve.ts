// Hiểu chữ học sinh gõ ở ô Ask your Coach hoặc keypad (Bộ tiêu chuẩn "Cách chọn bài"; Kế hoạch v2 12.1 Q5).
import { parseCode, parseTaskCode, resolveShortCode } from '@gsec/codes';
import type { TaskList } from '@gsec/content';
import { reportTitle } from '../report/model';

export type Resolved =
  | { kind: 'open'; code: string }
  | { kind: 'which'; digits: string; codes: string[] }
  | { kind: 'noEnd'; digits: string }
  | { kind: 'report'; code: string }
  | { kind: 'digits' }
  | { kind: 'fixed' };

export function onlyDigits(s: string): boolean {
  return /^\d+$/.test(s.trim());
}

export function resolveInput(input: string, list: TaskList | null): Resolved {
  const s = input.trim().replace(/\s+/g, '');
  if (!onlyDigits(s)) return { kind: 'fixed' };
  if (s.length === 5) {
    const r = parseCode(s);
    if (r.ok && r.value.kind !== 'task') return { kind: 'report', code: s };
    return parseTaskCode(s) ? { kind: 'open', code: s } : { kind: 'digits' };
  }
  if (s.length === 3) {
    const codes = list?.tasks.map((t) => t.code) ?? [];
    const r = resolveShortCode(s, list?.grade ?? 6, codes);
    if (r.kind === 'one') return { kind: 'open', code: r.code };
    if (r.kind === 'many') return { kind: 'which', digits: s, codes: r.codes };
    return { kind: 'noEnd', digits: s };
  }
  return { kind: 'digits' };
}

/** Keypad: tên bài và mã sẽ mở theo các số đã gõ (mã bài hoặc mã báo cáo 5 số, hoặc 3 số cuối khớp đúng một bài). */
export function keypadTarget(value: string, list: TaskList | null): { code: string | null; title: string | null } {
  const find = (code: string) => list?.tasks.find((t) => t.code === code) ?? null;
  if (value.length === 5 && parseTaskCode(value)) return { code: value, title: find(value)?.title ?? null };
  const report = parseCode(value);
  if (report.ok && report.value.kind !== 'task') return { code: value, title: reportTitle({ unit: report.value.unit, lesson: report.value.kind === 'lessonReport' ? report.value.lesson : null }) };
  if (value.length === 3) {
    const r = resolveInput(value, list);
    if (r.kind === 'open') return { code: r.code, title: find(r.code)?.title ?? null };
  }
  return { code: null, title: null };
}

/** Chip Lesson ở keypad: các bài của Lesson đang gõ (số thứ 4 của mã, hoặc số thứ 2 của 3 số cuối), mặc định Lesson gần nhất. */
export function keypadChips(value: string, list: TaskList | null, lastLesson: number) {
  if (!list) return [];
  const lessonDigit = value.length >= 4 ? value[3] : value.length >= 2 && value.length <= 3 ? value[1] : undefined;
  const lesson = lessonDigit && /\d/.test(lessonDigit) && list.tasks.some((t) => t.lesson === Number(lessonDigit)) ? Number(lessonDigit) : lastLesson;
  const target = keypadTarget(value, list).code;
  return list.tasks
    .filter((t) => t.lesson === lesson)
    .map((t) => ({ code: t.code, label: t.code, done: t.done, match: t.code === target }));
}
