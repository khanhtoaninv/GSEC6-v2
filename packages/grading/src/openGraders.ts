// Bộ chấm của các bài mở do AI xét (Spec 8.5; Kế hoạch v2 12.3 bước 3.9–3.11): viết theo khung, đoạn văn, bài nói, biểu mẫu.
// Bọc rubric.ts và form.ts thành giao diện chung; vẫn là hàm thuần, API gọi AI giữa `plan` và `apply`.
import { AttemptApi, type Answer } from '@gsec/content';
import { GradingError } from './errors';
import { applyForm, applyFormRepair, finishForm, initForm, keepForm, planForm, planFormRepair, stepForm, type FormBody, type FormState } from './form';
import type { StepTexts } from './ladder';
import { resumeBatch, resumeUnits } from './resume';
import { applyRubric, finishRubric, fromPara, fromTalk, fromWrite, initRubric, keepRubric, keptEntry, planRubric, rubricDone, rubricLabel, skipRubric, stepRubric, type RubricSpec, type RubricState } from './rubric';
import type { FinishCore, FormGrader, FormTextsAndParams, RubricGrader } from './types';

/** Gợi ý dự phòng: khóa chữ bậc 1, 2, 3 của dạng bài. */
type Fallback = readonly [string, string, string];

const viFrom = (t: FormTextsAndParams) => Number(t.params.viFromTry ?? 2);
function rubricTexts(t: FormTextsAndParams, keys: Fallback): StepTexts {
  return { fallback: keys.map((k) => t.texts[k] ?? '') as [string, string, string], viFromTry: viFrom(t) };
}

interface TalkState extends RubricState {
  /** Điểm phát âm của bản thu gần nhất; null khi chưa có hoặc không chấm được. */
  sound: number | null;
}

interface RubricParts<S extends RubricState> {
  maxChars: number;
  fallback: Fallback;
  /** Gợi ý khi chỉ còn thiếu tiêu chí chấm bằng số liệu (phát âm), không liên quan tới ý hay câu. */
  soundFallback?: Fallback;
  init(spec: RubricSpec): S;
  /** `spoken`: câu trả lời đang chấm được nói bằng micro. */
  spec(body: unknown, state: S | null, spoken: boolean): RubricSpec;
  /** Sửa card kết thúc theo dạng: bỏ bảng tiêu chí, thêm câu hỏi. */
  core?(core: FinishCore, spec: RubricSpec): FinishCore;
  sound?: RubricGrader['sound'];
}

function rubric<S extends RubricState>(p: RubricParts<S>): RubricGrader {
  const plain = (b: unknown) => p.spec(b, null, false);
  /** Từng tiêu chí của một phần có hay thiếu ở lần chấm gần nhất. */
  const metIn = (spec: RubricSpec, s: S, item: number) => {
    const missing = s.log[item]?.at(-1)?.missing ?? [];
    return (spec.units[item]?.criteria ?? []).map((c) => !missing.includes(c.id));
  };
  const grader: RubricGrader = {
    flow: 'rubric',
    maxChars: p.maxChars,
    init: (b) => p.init(plain(b)),
    at: (s) => (s as S).at,
    plan: (b, s, item, answer) => planRubric(plain(b), s as S, item, answer),
    apply(b, s, item, answer, mode, verdict) {
      const spec = p.spec(b, s as S, mode === 'speak');
      const { state, ok } = applyRubric(spec, s as S, item, answer, mode, verdict);
      return {
        state,
        ok,
        done: rubricDone(state),
        label: ok ? rubricLabel(state, item) : null,
        met: metIn(spec, state as S, item),
        praise: verdict.praise,
      };
    },
    moveOn(b, s, item, skip) {
      const spec = plain(b);
      const state = skip ? skipRubric(spec, s as S, item, skip.answer, skip.mode) : keepRubric(spec, s as S, item);
      return { state, done: rubricDone(state), label: rubricLabel(state, item), answer: keptEntry(spec, state, item)?.text };
    },
    step(b, s, t) {
      const spec = plain(b);
      const { at, log } = s as S;
      const missing = log[at]?.at(-1)?.missing ?? [];
      const onlySound = missing.length > 0 && missing.every((id) => spec.units[at]?.criteria.find((c) => c.id === id)?.fixed);
      return stepRubric(spec, s as S, rubricTexts(t, (onlySound && p.soundFallback) || p.fallback));
    },
    resume(b, state, t) {
      const s = state as S;
      const spec = plain(b);
      const last = s.log[s.at]?.at(-1);
      return resumeUnits(
        s.at,
        (i) => ({ answer: keptEntry(spec, s, i)?.text ?? '', label: rubricLabel(s, i) }),
        grader.step(b, s, t),
        last ? { answer: last.text, praise: last.praise, met: metIn(spec, s, s.at) } : null,
      );
    },
    finish(b, state) {
      const s = state as S;
      const spec = plain(b);
      const core: FinishCore = finishRubric(spec, s);
      return {
        core: p.core ? p.core(core, spec) : core,
        units: core.items.map((it, index) => ({
          index,
          answers: { first: s.log[index]?.[0]?.text ?? null, final: it.answer, all: s.log[index] },
          tries: it.tries,
          label: it.label,
          hintsUsed: it.tries - (it.label === 'kept' ? 0 : 1),
          inputMode: s.log[index]?.at(-1)?.mode ?? 'type',
        })),
      };
    },
    ...(p.sound ? { sound: p.sound } : {}),
  };
  return grader;
}

/** Mỗi câu đã có nhãn riêng nên không cần bảng tiêu chí. */
export const write = rubric({
  maxChars: AttemptApi.TEXT_MAX.line,
  fallback: ['write.l2', 'write.l2', 'write.l3'],
  init: initRubric,
  spec: (b) => fromWrite(b as never),
  core: ({ criteria: _criteria, ...core }) => core,
});

export const para = rubric({
  maxChars: AttemptApi.TEXT_MAX.long,
  fallback: ['para.l2', 'para.l2', 'para.l3'],
  init: initRubric,
  spec: (b) => fromPara(b as never),
});

/** Bài nói tính là rõ khi điểm phát âm từ mức đọc câu của bài Nói theo mẫu trở lên. */
const CLEAR = 70;

export const talk = rubric<TalkState>({
  maxChars: AttemptApi.TEXT_MAX.long,
  fallback: ['talk.aiFix', 'talk.l2', 'talk.l3'],
  soundFallback: ['talk.sound1', 'talk.sound2', 'talk.sound3'],
  init: (spec) => ({ ...initRubric(spec), sound: null }),
  spec(b, s, spoken) {
    const sound = spoken ? (s?.sound ?? null) : null;
    return fromTalk(b as never, sound === null ? null : sound >= CLEAR);
  },
  core: (core, spec) => ({ ...core, items: core.items.map((it, i) => ({ ...it, prompt: spec.units[i]?.prompt })) }),
  sound: {
    needs: (b, item) => fromTalk(b as never, null).units[item]?.criteria.some((c) => c.unchecked) ?? false,
    note: (s, score): TalkState => ({ ...(s as TalkState), sound: score }),
  },
});

function line(a: Answer): string {
  if (typeof a !== 'string') throw new GradingError('Sai kiểu câu trả lời.');
  return a;
}
const formTexts = (t: FormTextsAndParams) => ({ texts: t.texts, viFromTry: viFrom(t) });

export const form: FormGrader = {
  flow: 'form',
  init: (b) => initForm(b as FormBody),
  plan: (b, s, answers) => planForm(b as FormBody, s as FormState, answers.map(line)),
  first(b, s, answers, verdict) {
    const state = applyForm(b as FormBody, s as FormState, answers.map(line), verdict);
    return { state, results: state.ok.map((ok, i) => ({ n: i + 1, answer: state.last[i] ?? null, ok })) };
  },
  planRepair: (b, s, item, a) => planFormRepair(b as FormBody, s as FormState, item, line(a)),
  repair: (b, s, item, a, verdict) => applyFormRepair(b as FormBody, s as FormState, item, line(a), verdict),
  keep: (s, item) => keepForm(s as FormState, item),
  hears(b, s, item) {
    const { first, queue } = s as FormState;
    return (b as FormBody).fields[item]?.kind === 'text' && (first === null || queue[0] === item);
  },
  step: (b, s, t) => stepForm(b as FormBody, s as FormState, formTexts(t)),
  resume: (b, s, t) => resumeBatch(s as FormState, stepForm(b as FormBody, s as FormState, formTexts(t)), (a) => a),
  finish(b, state) {
    const s = state as FormState;
    const core = finishForm(b as FormBody, s);
    return {
      core,
      units: core.items.map((it, index) => ({
        index,
        answers: { first: s.first?.[index] ?? null, final: it.answer },
        tries: it.tries,
        label: it.label,
        hintsUsed: it.tries - (it.label === 'kept' ? 0 : 1),
        inputMode: (b as FormBody).fields[index]?.kind === 'choice' ? 'tap' : 'type',
      })),
    };
  },
};
