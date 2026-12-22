// Chấm Rubric AI khuôn Từng đơn vị (Spec 7.1, 8.5; Kế hoạch v2 12.3.3 và bước 3.5): câu theo khung, đoạn văn, bài nói.
// Hàm thuần, không gọi mạng: `planRubric` nói cần hỏi AI gì, API gọi dịch vụ, `applyRubric` ghi kết quả.
import type { InputMode, UnitStep } from '@gsec/content';
import { GradingError } from './errors';
import { hintFor } from './hints';
import type { StepTexts } from './ladder';
import { hasAny } from './phrases';

/** Lời sửa của người soạn cho một tiêu chí: gợi ý dự phòng khi AI không có góp ý. */
export interface Fix {
  en: string;
  vi: string;
}
export interface Criterion {
  id: string;
  text: string;
  /** Kết quả quy tắc từ khóa; null khi chỉ AI mới xét được. */
  rule: ((answer: string) => boolean) | null;
  /** Luôn theo quy tắc, AI không đổi được (đếm số mục, đúng trường đã chọn, điểm phát âm). */
  fixed?: boolean;
  fix?: Fix | undefined;
}
export interface RubricUnit {
  prompt: string;
  criteria: Criterion[];
}
export interface RubricSpec {
  units: RubricUnit[];
  maxTips: 1 | 2;
  instructions?: string | undefined;
}
/** Thứ cần hỏi AI cho một lần chấm; khớp `JudgeRequest` của adapters, thiếu mã ẩn danh. */
export interface RubricAsk {
  prompt: string;
  answer: string;
  criteria: { id: string; text: string; ruleMet: boolean | null }[];
  maxTips: 1 | 2;
  instructions?: string | undefined;
}
export interface Verdict {
  praise: string | null;
  criteria: { id: string; met: boolean }[];
  tips: string[];
}
interface Entry {
  text: string;
  mode: InputMode;
  /** Id các tiêu chí còn thiếu ở lần này. */
  missing: string[];
  praise: string | null;
  tips: string[];
}
export interface RubricState {
  at: number;
  log: Entry[][];
  kept: number[];
}
export type RubricLabel = 'ready' | 'improved' | 'kept';

/** Một lần đầu và ba lần sửa; sau đó không gọi AI nữa, chỉ còn Keep (Q5 của GĐ3). */
export const MAX_CHECKS = 4;

/* ---- Đưa nội dung từng dạng về cùng một hình ---- */

interface WriteBody {
  frames: { stem: string; rules: { label: string; phrases: string[] }[]; correction?: Fix }[];
}
export const fromWrite = (b: WriteBody): RubricSpec => ({
  maxTips: 1,
  units: b.frames.map((f) => ({
    prompt: f.stem,
    criteria: f.rules.map((r, i) => ({ id: `c${i + 1}`, text: r.label, rule: (a: string) => hasAny(a, r.phrases), fix: f.correction })),
  })),
});

interface ParaBody {
  help: string;
  criteria: { label: string; keywords: string[][]; correction?: Fix }[];
}
export const fromPara = (b: ParaBody): RubricSpec => ({
  maxTips: 1,
  units: [
    {
      prompt: b.help,
      criteria: b.criteria.map((c, i) => ({ id: `c${i + 1}`, text: c.label, rule: (a: string) => c.keywords.every((g) => hasAny(a, g)), fix: c.correction })),
    },
  ],
});

interface TalkBody {
  prompt: string;
  followUp: string;
  rubric: { criterion: string }[];
  aiInstructions?: string;
}
/**
 * Bài nói: tiêu chí cuối (câu hỏi thêm) thuộc Question 2, các tiêu chí trước thuộc Question 1. Phát âm lấy từ điểm
 * phát âm ở máy chủ, không suy từ chữ (Spec 8.4); `pronunciationOk` null là chưa chấm được, không tính là thiếu.
 */
export function fromTalk(b: TalkBody, pronunciationOk: boolean | null): RubricSpec {
  const all = b.rubric.map(({ criterion }, i): Criterion => {
    const sound = /^pronunciation/i.test(criterion);
    return { id: `c${i + 1}`, text: criterion, rule: sound ? () => pronunciationOk ?? true : null, fixed: sound };
  });
  return {
    maxTips: 2,
    instructions: b.aiInstructions,
    units: [
      { prompt: b.prompt, criteria: all.slice(0, -1) },
      { prompt: b.followUp, criteria: all.slice(-1) },
    ],
  };
}

/* ---- Chấm ---- */

/** Câu hỏi gửi AI: tiêu chí `fixed` không gửi vì đã có kết quả chắc chắn. */
export function askFor(unit: RubricUnit, answer: string, spec: Pick<RubricSpec, 'maxTips' | 'instructions'>): RubricAsk {
  return {
    prompt: unit.prompt,
    answer,
    criteria: unit.criteria.filter((c) => !c.fixed).map((c) => ({ id: c.id, text: c.text, ruleMet: c.rule ? c.rule(answer) : null })),
    maxTips: spec.maxTips,
    instructions: spec.instructions,
  };
}

/** Id các tiêu chí còn thiếu: tiêu chí `fixed` theo quy tắc, còn lại theo AI. */
export function missingIn(unit: RubricUnit, answer: string, v: Verdict): string[] {
  const met = new Map(v.criteria.map((c) => [c.id, c.met]));
  return unit.criteria.filter((c) => !(c.fixed ? c.rule?.(answer) : met.get(c.id))).map((c) => c.id);
}

export const initRubric = (spec: RubricSpec): RubricState => ({ at: 0, log: spec.units.map(() => []), kept: [] });

function current(spec: RubricSpec, s: RubricState, item: number): RubricUnit {
  const u = spec.units[item];
  if (item !== s.at || !u) throw new GradingError('Không phải phần đang làm.');
  return u;
}

export function planRubric(spec: RubricSpec, s: RubricState, item: number, answer: string): RubricAsk {
  const u = current(spec, s, item);
  if (answer.trim() === '') throw new GradingError('Câu trả lời trống.');
  if ((s.log[item]?.length ?? 0) >= MAX_CHECKS) throw new GradingError('Đã hết lần sửa.');
  return askFor(u, answer.trim(), spec);
}

export function applyRubric(spec: RubricSpec, s: RubricState, item: number, answer: string, mode: InputMode, v: Verdict): { state: RubricState; ok: boolean } {
  const missing = missingIn(current(spec, s, item), answer.trim(), v);
  const entry: Entry = { text: answer.trim(), mode, missing, praise: v.praise, tips: v.tips };
  const ok = missing.length === 0;
  return { state: { ...s, at: ok ? item + 1 : item, log: s.log.map((l, i) => (i === item ? [...l, entry] : l)) }, ok };
}

/** Keep: có từ góp ý đầu tiên (Spec 7.1). */
export function keepRubric(spec: RubricSpec, s: RubricState, item: number): RubricState {
  current(spec, s, item);
  if (!s.log[item]?.length) throw new GradingError('Chưa có bài để giữ.');
  return { ...s, at: item + 1, kept: [...s.kept, item] };
}

export const rubricDone = (s: RubricState) => s.at === s.log.length;

export function rubricLabel(s: RubricState, i: number): RubricLabel {
  if (s.kept.includes(i)) return 'kept';
  return s.log[i]?.length === 1 ? 'ready' : 'improved';
}

/** Gợi ý của Rubric (Spec 7.2): bậc 1 là góp ý của AI, không có thì lời sửa của người soạn. */
export function rubricHint(tryNo: number, tips: string[], fix: Fix | undefined, t: StepTexts) {
  const second = tips.length ? fix?.en : undefined;
  return hintFor(tryNo, [tips.join(' ') || (fix?.en ?? ''), second ?? '', fix?.vi ?? ''], undefined, t.fallback, t.viFromTry);
}

export function stepRubric(spec: RubricSpec, s: RubricState, t: StepTexts): (UnitStep & { canRetry: boolean; missing: string[] }) | null {
  const log = s.log[s.at] ?? [];
  const last = log.at(-1);
  if (!last) return null;
  const fix = spec.units[s.at]?.criteria.find((c) => last.missing.includes(c.id))?.fix;
  const tryNo = log.length + 1;
  return { item: s.at, n: s.at + 1, tryNo, exit: true, canRetry: log.length < MAX_CHECKS, missing: last.missing, ...rubricHint(tryNo, last.tips, fix, t) };
}

/** Trạng thái từng tiêu chí để báo cáo và cho card kết thúc: đạt ngay, đạt sau sửa, hoặc giữ kèm góp ý. */
export function criteriaLabels(spec: RubricSpec, s: RubricState): { text: string; label: RubricLabel }[] {
  return spec.units.flatMap((u, i) => {
    const log = s.log[i] ?? [];
    const lacks = (e: Entry | undefined, id: string) => !e || e.missing.includes(id);
    return u.criteria.map((c) => ({ text: c.text, label: lacks(log.at(-1), c.id) ? ('kept' as const) : lacks(log[0], c.id) ? ('improved' as const) : ('ready' as const) }));
  });
}

export function finishRubric(spec: RubricSpec, s: RubricState) {
  if (!rubricDone(s)) throw new GradingError('Bài chưa xong.');
  const items = spec.units.map((_, i) => ({ n: i + 1, answer: s.log[i]?.at(-1)?.text ?? null, tries: s.log[i]?.length ?? 0, label: rubricLabel(s, i) }));
  return { kind: 'open' as const, items, criteria: criteriaLabels(spec, s), firstCount: items.filter((x) => x.label === 'ready').length, total: items.length };
}
