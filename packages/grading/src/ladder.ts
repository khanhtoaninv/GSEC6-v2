// Bậc thang sửa lỗi dùng chung của khuôn Cả bài (Spec 6.1, 7.2): lượt đầu, hàng đợi câu sai, đếm lượt.
import { GradingError } from './errors';
import { hintFor, type Hint } from './hints';

/** Trạng thái lượt làm lưu ở máy chủ (cột `attempt.state`); `A` là kiểu câu trả lời của một câu. */
export interface LadderState<A> {
  first: (A | null)[] | null;
  /** Câu trả lời mới nhất của từng câu. */
  last: (A | null)[];
  tries: number[];
  ok: boolean[];
  /** Câu còn phải sửa, theo thứ tự từ trái sang phải. */
  queue: number[];
  /** Số câu sai ở lượt đầu (mẫu số của "1 of 5"). */
  repairTotal: number;
}

export interface StepTexts {
  /** Gợi ý mặc định của Task Form: <nhóm chữ>.hint1–3. */
  fallback: readonly [string, string, string];
  viFromTry: number;
}

export function initLadder<A>(n: number): LadderState<A> {
  return { first: null, last: Array(n).fill(null), tries: Array(n).fill(0), ok: Array(n).fill(false), queue: [], repairTotal: 0 };
}

export function requireFresh(s: LadderState<unknown>): void {
  if (s.first !== null) throw new GradingError('Đã nộp lượt đầu.');
}

export function submitFirst<A>(answers: A[], ok: boolean[]): LadderState<A> {
  const queue = ok.flatMap((v, i) => (v ? [] : [i]));
  return { first: [...answers], last: [...answers], tries: ok.map(() => 1), ok, queue, repairTotal: queue.length };
}

export function requireCurrent(s: LadderState<unknown>, item: number): void {
  if (s.queue[0] !== item) throw new GradingError('Không phải câu đang sửa.');
}

export function submitRepair<A, S extends LadderState<A>>(s: S, item: number, answer: A, ok: boolean): S {
  return {
    ...s,
    last: s.last.map((v, i) => (i === item ? answer : v)),
    tries: s.tries.map((v, i) => (i === item ? v + 1 : v)),
    ok: s.ok.map((v, i) => (i === item ? ok : v)),
    queue: ok ? s.queue.slice(1) : s.queue,
  };
}

/** Phần chung của bước sửa hiện tại (chưa có danh sách khóa); null khi đã sửa xong. */
export function ladderStep(s: LadderState<unknown>, hintOf: (i: number) => Hint, general: Hint, t: StepTexts) {
  const i = s.queue[0];
  if (i === undefined) return null;
  const tryNo = (s.tries[i] as number) + 1;
  return {
    item: i,
    n: i + 1,
    tryNo,
    order: s.repairTotal - s.queue.length + 1,
    count: s.repairTotal,
    ...hintFor(tryNo, hintOf(i), general, t.fallback, t.viFromTry),
  };
}

export function isDone(s: LadderState<unknown>): boolean {
  return s.first !== null && s.queue.length === 0;
}

export function requireDone(s: LadderState<unknown>): void {
  if (!isDone(s)) throw new GradingError('Bài chưa xong.');
}
