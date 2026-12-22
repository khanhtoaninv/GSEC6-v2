// Danh mục bộ chấm theo Task Form (Kế hoạch v2 12.2 bước 2.2). Thêm dạng mới = thêm một dòng ở GRADERS;
// route và lượt làm chỉ tra danh mục, không có nhánh theo tên dạng.
import type { Answer, Finish, FormId, InputMode, ItemResult, RepairStep, UnitStep } from '@gsec/content';
import { finishBlanks, firstBlanks, initBlanks, repairBlanks, stepBlanks, type BlanksBody, type BlanksState } from './blanks';
import { currentStep, finishChoose, firstTry, initChoose, repair, type ChooseBody, type ChooseState } from './choose';
import { GradingError } from './errors';
import type { LadderState, StepTexts } from './ladder';
import { tryLabel } from './labels';
import { finishNoKey, saveChoice, type NoKeyBody } from './noKey';
import { finishOrder, firstOrder, initOrder, repairOrder, stepOrder, type OrderBody, type OrderState } from './order';
import { finishSequence, initSequence, sequenceDone, sequenceLabel, stepUnit, submitUnit, type SequenceBody, type SequenceState } from './sequence';

/** Phần card kết thúc do bộ chấm tạo; API thêm script, mã kế tiếp. */
export type FinishCore = Omit<Finish, 'next' | 'unitDone' | 'script'>;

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
  finish(body: unknown, state: unknown): { core: FinishCore; units: UnitRecord[] };
}
/** Bài làm từng câu (khuôn Từng đơn vị, Spec 6.2). */
export interface SequenceGrader {
  flow: 'sequence';
  init(body: unknown): unknown;
  /** Đơn vị đang làm; bằng tổng số khi đã xong. */
  at(state: unknown): number;
  unit(body: unknown, state: unknown, item: number, answer: string, mode: InputMode): { state: unknown; ok: boolean; done: boolean; label: Finish['items'][number]['label'] | null };
  step(body: unknown, state: unknown, t: FormTextsAndParams): UnitStep | null;
  finish(body: unknown, state: unknown): { core: FinishCore; units: UnitRecord[] };
}
/** Bài chỉ ghi nhận lựa chọn, không chấm. */
export interface SaveGrader {
  flow: 'save';
  init(body: unknown): null;
  save(body: unknown, choice: string, other?: string): { core: FinishCore; units: UnitRecord[] };
}
export type Grader = BatchGrader | SequenceGrader | SaveGrader;

function stepTexts(t: FormTextsAndParams, group: string): StepTexts {
  const hint = (i: number) => t.texts[`${group}.hint${i}`] ?? '';
  return { fallback: [hint(1), hint(2), hint(3)], viFromTry: Number(t.params.viFromTry ?? 2) };
}

const isLine = (a: Answer): a is string => typeof a === 'string';
const isList = (a: Answer): a is string[] => Array.isArray(a);

interface BatchParts<B, S extends LadderState<A>, A extends Answer> {
  /** Nhóm chữ chứa gợi ý mặc định. */
  group: string;
  inputMode: UnitRecord['inputMode'];
  isAnswer(a: Answer): a is A;
  init(b: B): S;
  first(b: B, s: S, answers: A[]): { state: S; results: ItemResult[] };
  repair(b: B, s: S, item: number, answer: A): { state: S; ok: boolean };
  step(b: B, s: S, t: StepTexts): RepairStep | null;
  finish(b: B, s: S): FinishCore;
}

/** Bọc các hàm thuần có kiểu của một dạng thành bộ chấm chung; kiểm kiểu câu trả lời ở một chỗ. */
function batch<B, S extends LadderState<A>, A extends Answer>(p: BatchParts<B, S, A>): BatchGrader {
  const check = (a: Answer): A => {
    if (!p.isAnswer(a)) throw new GradingError('Sai kiểu câu trả lời.');
    return a;
  };
  return {
    flow: 'batch',
    init: (b) => p.init(b as B),
    first: (b, s, answers) => p.first(b as B, s as S, answers.map(check)),
    repair: (b, s, item, a) => p.repair(b as B, s as S, item, check(a)),
    step: (b, s, t) => p.step(b as B, s as S, stepTexts(t, p.group)),
    finish(b, state) {
      const s = state as S;
      return {
        core: p.finish(b as B, s),
        units: s.tries.map((tries, index) => ({
          index,
          answers: { first: s.first?.[index] ?? null, final: s.last[index] ?? null },
          tries,
          label: tryLabel(tries),
          hintsUsed: tries - 1,
          inputMode: p.inputMode,
        })),
      };
    },
  };
}

const choose = batch<ChooseBody, ChooseState, string>({
  group: 'choose',
  inputMode: 'tap',
  isAnswer: isLine,
  init: initChoose,
  first: firstTry,
  repair,
  step: currentStep,
  finish: finishChoose,
});

const order = batch<OrderBody, OrderState, string>({
  group: 'order',
  inputMode: 'tap',
  isAnswer: isLine,
  init: initOrder,
  first: firstOrder,
  repair: repairOrder,
  step: stepOrder,
  finish: finishOrder,
});

const blanks = batch<BlanksBody, BlanksState, string[]>({
  group: 'blanks',
  inputMode: 'type',
  isAnswer: isList,
  init: initBlanks,
  first: firstBlanks,
  repair: repairBlanks,
  step: stepBlanks,
  finish: finishBlanks,
});

const sentences: SequenceGrader = {
  flow: 'sequence',
  init: (b) => initSequence(b as SequenceBody),
  at: (s) => (s as SequenceState).at,
  unit(b, s, item, answer, mode) {
    const { state, ok } = submitUnit(b as SequenceBody, s as SequenceState, item, answer, mode);
    return { state, ok, done: sequenceDone(state), label: ok ? sequenceLabel(state, item) : null };
  },
  step: (b, s, t) => stepUnit(b as SequenceBody, s as SequenceState, stepTexts(t, 'seq')),
  finish(b, state) {
    const s = state as SequenceState;
    const core = finishSequence(b as SequenceBody, s);
    return {
      core,
      units: core.items.map((it, index) => ({
        index,
        answers: { first: s.log[index]?.[0]?.text ?? null, final: it.answer, all: s.log[index] },
        tries: it.tries,
        label: it.label,
        hintsUsed: it.tries - 1,
        inputMode: s.log[index]?.at(-1)?.mode ?? 'type',
      })),
    };
  },
};

const noKey: SaveGrader = {
  flow: 'save',
  init: () => null,
  save(b, choice, other) {
    const saved = saveChoice(b as NoKeyBody, choice, other);
    return { core: finishNoKey(saved), units: [{ index: 0, answers: { choice: saved }, tries: 1, label: null, hintsUsed: 0, inputMode: 'tap' }] };
  },
};

export const GRADERS: Partial<Record<FormId, Grader>> = {
  'choose.matrix': choose,
  'choose.bank': choose,
  'choose.noKey': noKey,
  'order.label': order,
  'order.pieces': sentences,
  'short.blanks': blanks,
  'short.sentence': sentences,
};

export function graderFor(form: string): Grader | null {
  return GRADERS[form as FormId] ?? null;
}
