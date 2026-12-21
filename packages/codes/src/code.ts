/**
 * Mã bài 5 chữ số `G UU L T` (Spec 3.1): khối · Unit (2 số) · Lesson · Task.
 * Task số 0 dành cho mã báo cáo: `G UU L 0` (Lesson) và `G UU 0 0` (Unit).
 * Mọi chỗ phân tích mã trong app đều gọi qua tệp này, để đổi định dạng chỉ sửa một nơi.
 */

export const LIMITS = {
  grade: { min: 6, max: 9 },
  unit: { min: 1, max: 99 },
  lesson: { min: 1, max: 9 },
  taskNo: { min: 1, max: 9 },
} as const;

export interface TaskAddress {
  grade: number;
  unit: number;
  lesson: number;
  taskNo: number;
}

export type ParsedCode =
  | ({ kind: 'task'; code: string } & TaskAddress)
  | { kind: 'lessonReport'; code: string; grade: number; unit: number; lesson: number }
  | { kind: 'unitReport'; code: string; grade: number; unit: number };

export type CodeError = 'format' | 'grade' | 'unit' | 'lesson';

export type ParseResult = { ok: true; value: ParsedCode } | { ok: false; error: CodeError };

const CODE_RE = /^(\d)(\d\d)(\d)(\d)$/;

function inRange(n: number, r: { min: number; max: number }): boolean {
  return n >= r.min && n <= r.max;
}

/** Phân tích chuỗi mã 5 số (mã bài hoặc mã báo cáo). */
export function parseCode(input: string): ParseResult {
  const m = CODE_RE.exec(input.trim());
  if (!m) return { ok: false, error: 'format' };
  const grade = Number(m[1]);
  const unit = Number(m[2]);
  const lesson = Number(m[3]);
  const taskNo = Number(m[4]);
  const code = `${m[1]}${m[2]}${m[3]}${m[4]}`;
  if (!inRange(grade, LIMITS.grade)) return { ok: false, error: 'grade' };
  if (!inRange(unit, LIMITS.unit)) return { ok: false, error: 'unit' };
  if (taskNo === 0) {
    if (lesson === 0) return { ok: true, value: { kind: 'unitReport', code, grade, unit } };
    return { ok: true, value: { kind: 'lessonReport', code, grade, unit, lesson } };
  }
  if (lesson === 0) return { ok: false, error: 'lesson' };
  return { ok: true, value: { kind: 'task', code, grade, unit, lesson, taskNo } };
}

/** Phân tích mã bài; mã báo cáo hay mã sai đều trả về null. */
export function parseTaskCode(input: string): (TaskAddress & { code: string }) | null {
  const r = parseCode(input);
  if (!r.ok || r.value.kind !== 'task') return null;
  const { code, grade, unit, lesson, taskNo } = r.value;
  return { code, grade, unit, lesson, taskNo };
}

export function isValidAddress(a: TaskAddress): boolean {
  return (
    Number.isInteger(a.grade) &&
    Number.isInteger(a.unit) &&
    Number.isInteger(a.lesson) &&
    Number.isInteger(a.taskNo) &&
    inRange(a.grade, LIMITS.grade) &&
    inRange(a.unit, LIMITS.unit) &&
    inRange(a.lesson, LIMITS.lesson) &&
    inRange(a.taskNo, LIMITS.taskNo)
  );
}

/** Ghép mã bài từ địa chỉ; địa chỉ ngoài giới hạn thì ném lỗi. */
export function formatCode(a: TaskAddress): string {
  if (!isValidAddress(a)) throw new RangeError(`Địa chỉ Task ngoài giới hạn: ${JSON.stringify(a)}`);
  return `${a.grade}${String(a.unit).padStart(2, '0')}${a.lesson}${a.taskNo}`;
}

/** Mã báo cáo Lesson `G UU L 0`. */
export function lessonReportCode(grade: number, unit: number, lesson: number): string {
  return formatCode({ grade, unit, lesson, taskNo: 1 }).slice(0, 4) + '0';
}

/** Mã báo cáo Unit `G UU 0 0`. */
export function unitReportCode(grade: number, unit: number): string {
  return formatCode({ grade, unit, lesson: 1, taskNo: 1 }).slice(0, 3) + '00';
}
