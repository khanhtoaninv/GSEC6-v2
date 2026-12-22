// Giao diện của các bộ chấm: mỗi khuôn luồng một kiểu, route chọn theo `flow`.
import type { Answer, Finish, InputMode, ItemResult, RepairStep, Resume, UnitStep } from '@gsec/content';
import type { RubricAsk, Verdict } from './rubric';
import type { planReading, Reading } from './scale';

/** Phần card kết thúc do bộ chấm tạo; API thêm script, mã kế tiếp. */
export type FinishCore = Omit<Finish, 'next' | 'unitDone' | 'script'>;

export type Label = Finish['items'][number]['label'];

/** Dữ liệu thô từng đơn vị ghi vào `attempt_unit` (Spec 10.1). */
export interface UnitRecord {
  index: number;
  answers: unknown;
  tries: number;
  label: string | null;
  hintsUsed: number;
  inputMode: 'tap' | InputMode;
}
export interface FormTextsAndParams {
  texts: Record<string, string>;
  params: Record<string, unknown>;
}

/** Bài nộp một lần (khuôn Cả bài, Spec 6.1). */
export interface BatchGrader {
  flow: 'batch';
  init(body: unknown): unknown;
  first(body: unknown, state: unknown, answers: Answer[]): { state: unknown; results: ItemResult[] };
  repair(body: unknown, state: unknown, item: number, answer: Answer): { state: unknown; ok: boolean };
  step(body: unknown, state: unknown, t: FormTextsAndParams): RepairStep | null;
  /** Phần đã nộp để mở tiếp bài làm dở; chưa nộp gì thì null. */
  resume(body: unknown, state: unknown, t: FormTextsAndParams): Resume | null;
  finish(body: unknown, state: unknown): { core: FinishCore; units: UnitRecord[] };
}
/** Bài làm từng câu (khuôn Từng đơn vị, Spec 6.2). */
export interface SequenceGrader {
  flow: 'sequence';
  init(body: unknown): unknown;
  /** Đơn vị đang làm; bằng tổng số khi đã xong. */
  at(state: unknown): number;
  unit(body: unknown, state: unknown, item: number, answer: string, mode: InputMode, t: FormTextsAndParams): UnitVerdict;
  /** Bỏ qua đơn vị đang làm; dạng không có lối ra thì không khai báo. */
  moveOn?(body: unknown, state: unknown, item: number, unchecked: boolean): MoveOn;
  step(body: unknown, state: unknown, t: FormTextsAndParams): UnitStep | null;
  resume(body: unknown, state: unknown, t: FormTextsAndParams): Resume | null;
  finish(body: unknown, state: unknown): { core: FinishCore; units: UnitRecord[] };
}
export interface UnitVerdict {
  state: unknown;
  ok: boolean;
  done: boolean;
  label: Label | null;
  /** Câu quá ngắn (Khóa mềm). */
  note?: 'short' | undefined;
  /** Câu Coach trả lời, chỉ có khi đạt. */
  reply?: string | undefined;
}
export interface MoveOn {
  state: unknown;
  done: boolean;
  label: Label;
  example?: string | undefined;
  reply?: string | undefined;
  /** Bản được giữ (bài nói: lần tốt nhất). */
  answer?: string | undefined;
  score?: number | undefined;
}
/** Bài đọc theo mẫu: chấm bằng điểm phát âm (khuôn Từng đơn vị, Thang điểm). API gọi dịch vụ giữa `plan` và `apply`. */
export interface ScaleGrader {
  flow: 'scale';
  init(body: unknown): unknown;
  at(state: unknown): number;
  plan(body: unknown, state: unknown, item: number): ReturnType<typeof planReading>;
  apply(body: unknown, state: unknown, item: number, reading: Reading, t: FormTextsAndParams): UnitVerdict & { score: number };
  moveOn(body: unknown, state: unknown, item: number, unchecked: boolean): MoveOn;
  step(body: unknown, state: unknown, t: FormTextsAndParams): UnitStep | null;
  resume(body: unknown, state: unknown, t: FormTextsAndParams): Resume | null;
  finish(body: unknown, state: unknown): { core: FinishCore; units: UnitRecord[] };
}
/** Bài mở từng phần do AI xét (câu theo khung, đoạn, bài nói). API gọi AI giữa `plan` và `apply` (Kế hoạch v2 12.3.3). */
export interface RubricGrader {
  flow: 'rubric';
  /** Số ký tự tối đa của một câu trả lời. */
  maxChars: number;
  init(body: unknown): unknown;
  at(state: unknown): number;
  plan(body: unknown, state: unknown, item: number, answer: string): RubricAsk;
  apply(body: unknown, state: unknown, item: number, answer: string, mode: InputMode, verdict: Verdict): RubricUnitVerdict;
  /** Giữ bài kèm góp ý; `skip` là bài chưa chấm được vì AI không dùng được. */
  moveOn(body: unknown, state: unknown, item: number, skip: { answer: string; mode: InputMode } | null): MoveOn;
  step(body: unknown, state: unknown, t: FormTextsAndParams): UnitStep | null;
  resume(body: unknown, state: unknown, t: FormTextsAndParams): Resume | null;
  finish(body: unknown, state: unknown): { core: FinishCore; units: UnitRecord[] };
  /** Bài nói: phần nào cần chấm phát âm, và ghi điểm vừa chấm vào trạng thái (không gửi về App). */
  sound?: { needs(body: unknown, item: number): boolean; note(state: unknown, score: number | null): unknown };
}
export interface RubricUnitVerdict extends UnitVerdict {
  /** Từng tiêu chí của phần này có hay thiếu, theo thứ tự trong nội dung. */
  met: boolean[];
  praise: string | null;
}
/** Biểu mẫu nộp một lần, AI xét từng dòng (khuôn Cả bài, có lối ra Keep it). */
export interface FormGrader {
  flow: 'form';
  init(body: unknown): unknown;
  plan(body: unknown, state: unknown, answers: Answer[]): RubricAsk;
  /** `verdict` null: AI không dùng được, học sinh xin nộp chưa chấm. */
  first(body: unknown, state: unknown, answers: Answer[], verdict: Verdict | null): { state: unknown; results: ItemResult[] };
  planRepair(body: unknown, state: unknown, item: number, answer: Answer): RubricAsk;
  repair(body: unknown, state: unknown, item: number, answer: Answer, verdict: Verdict): { state: unknown; ok: boolean };
  keep(state: unknown, item: number): unknown;
  /** Dòng này đang nhận chữ (dòng chữ lúc chưa nộp, hoặc dòng đang sửa) nên được dùng mic. */
  hears(body: unknown, state: unknown, item: number): boolean;
  step(body: unknown, state: unknown, t: FormTextsAndParams): RepairStep | null;
  resume(body: unknown, state: unknown, t: FormTextsAndParams): Resume | null;
  finish(body: unknown, state: unknown): { core: FinishCore; units: UnitRecord[] };
}
/** Bài chỉ ghi nhận lựa chọn, không chấm. */
export interface SaveGrader {
  flow: 'save';
  init(body: unknown): null;
  save(body: unknown, choice: string, other?: string): { core: FinishCore; units: UnitRecord[] };
}
export type Grader = BatchGrader | SequenceGrader | ScaleGrader | RubricGrader | FormGrader | SaveGrader;
