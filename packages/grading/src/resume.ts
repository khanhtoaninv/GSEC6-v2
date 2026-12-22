// Dựng lại phần học sinh đã nộp từ trạng thái lượt làm, để App mở lại đúng chỗ (Spec 4.5). Chỉ gồm những gì App đã được
// thấy trước đó: câu trả lời của em, nhãn, gợi ý của bước đang sửa; câu mẫu và câu Coach trả lời chỉ của đơn vị đã qua.
import type { RepairStep, Resume, UnitStep } from '@gsec/content';
import type { LadderState } from './ladder';

type Units = Extract<Resume, { flow: 'sequence' }>;
type DoneUnit = Units['done'][number];
type LastTry = NonNullable<Units['last']>;

/** Khuôn Cả bài: chưa nộp lượt đầu thì null. `show` là cách hiện một câu trả lời, `n` là số ghi trên ô. */
export function resumeBatch<A>(s: LadderState<A>, step: RepairStep | null, show: (a: A) => string, n: (i: number) => number = (i) => i + 1): Resume | null {
  if (s.first === null || !step) return null;
  const text = (a: A | null | undefined) => (a === null || a === undefined ? null : show(a));
  return {
    flow: 'batch',
    results: s.first.map((a, i) => ({ n: n(i), answer: text(a), ok: s.ok[i] === true && s.tries[i] === 1 })),
    fixed: s.last.map((a, i) => (s.ok[i] && (s.tries[i] ?? 0) > 1 ? text(a) : null)),
    last: text(s.last[step.item]),
    step,
  };
}

/** Khuôn Từng đơn vị: chưa nộp đơn vị nào thì null. */
export function resumeUnits(at: number, unit: (i: number) => DoneUnit, step: UnitStep | null, last: LastTry | null = null): Resume | null {
  if (at === 0 && !step) return null;
  return { flow: 'sequence', done: Array.from({ length: at }, (_, i) => unit(i)), step, last: step ? last : null };
}
