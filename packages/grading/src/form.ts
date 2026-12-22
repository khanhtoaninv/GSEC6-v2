// Chấm biểu mẫu thẻ (Spec 8.5: 60154, 60175; Kế hoạch v2 12.3 bước 3.5): nộp một lần, mỗi dòng một tiêu chí.
// Đếm số mục và đối chiếu trường đã chọn luôn theo quy tắc; các dòng khác AI xét. Khuôn Cả bài, thêm lối ra Keep it.
import { fillText, type RepairStep } from '@gsec/content';
import { GradingError } from './errors';
import type { Hint } from './hints';
import { hintFor } from './hints';
import { same } from './labels';
import { initLadder, isDone, requireCurrent, requireFresh, submitFirst, submitRepair, type LadderState } from './ladder';
import { hasAny } from './phrases';
import { MAX_CHECKS, askFor, missingIn, type Criterion, type Fix, type RubricAsk, type RubricLabel, type Verdict } from './rubric';

interface Field {
  label: string;
  kind: 'text' | 'choice';
  choices?: string[] | undefined;
  count?: number | undefined;
  role?: 'school' | 'fact' | 'activity' | undefined;
  correction?: Fix | undefined;
}
export interface FormBody {
  cardTitle: string;
  help: string;
  fields: Field[];
  schools?: { name: string; facts: string[][]; activities: string[][] }[] | undefined;
}
export interface FormState extends LadderState<string> {
  kept: number[];
  /** Dòng chưa qua AI vì AI lỗi hoặc hết lượt lúc nộp (nhãn Not checked). */
  unchecked: number[];
}
export interface FormStepTexts {
  /** Chữ nhóm `form.*` của Task Form. */
  texts: Record<string, string>;
  viFromTry: number;
}

/** Số mục trong một dòng: ngăn bằng phẩy, chấm phẩy, gạch chéo, xuống dòng, "and", "&"; mục lặp chỉ tính một. */
export function countItems(line: string): number {
  const parts = line.toLowerCase().split(/[,;/&\n]|\band\b/).map((x) => x.trim().replace(/^(a|an|the)\s+|[.!]+$/g, ''));
  return new Set(parts.filter(Boolean)).size;
}

const schoolOf = (b: FormBody, answers: (string | null)[]) => answers[b.fields.findIndex((f) => f.role === 'school')] ?? '';

function criterion(b: FormBody, i: number, answers: (string | null)[]): Criterion {
  const f = b.fields[i] as Field;
  const base = { id: `f${i + 1}`, text: f.label, fix: f.correction };
  if (f.count) return { ...base, fixed: true, rule: (a) => countItems(a) >= (f.count as number) };
  if (f.role === 'fact' || f.role === 'activity') {
    const school = b.schools?.find((s) => same(s.name, schoolOf(b, answers)));
    const groups = (f.role === 'fact' ? school?.facts : school?.activities) ?? [];
    return { ...base, fixed: true, rule: (a) => groups.some((g) => hasAny(a, g)) };
  }
  return { ...base, rule: null };
}

function checkedAnswer(f: Field, answer: string | undefined): string {
  const a = answer?.trim() ?? '';
  if (!a) throw new GradingError('Còn dòng trống.');
  if (f.kind === 'choice' && !f.choices?.some((c) => same(c, a))) throw new GradingError('Lựa chọn không hợp lệ.');
  return a;
}

/** Gộp các dòng chữ cần xét vào một câu hỏi cho AI; dòng lựa chọn không cần xét. */
function unitOf(b: FormBody, items: number[], answers: (string | null)[]) {
  return { prompt: `${b.cardTitle}. ${b.help}`, criteria: items.filter((i) => b.fields[i]?.kind === 'text').map((i) => criterion(b, i, answers)) };
}
const joined = (b: FormBody, items: number[], answers: (string | null)[]) => items.map((i) => `${b.fields[i]?.label}: ${answers[i] ?? ''}`).join('\n');

export const initForm = (b: FormBody): FormState => ({ ...initLadder<string>(b.fields.length), kept: [], unchecked: [] });

/** Câu hỏi cho AI khi nộp cả thẻ; `criteria` trống nghĩa là không cần gọi. */
export function planForm(b: FormBody, s: FormState, answers: string[]): RubricAsk {
  requireFresh(s);
  if (answers.length !== b.fields.length) throw new GradingError('Thiếu dòng.');
  const clean = b.fields.map((f, i) => checkedAnswer(f, answers[i]));
  const all = clean.map((_, i) => i);
  return askFor(unitOf(b, all, clean), joined(b, all, clean), { maxTips: 1 });
}

/** Tiêu chí `fixed` xét trên đúng chữ của dòng, không phải cả thẻ. */
function met(b: FormBody, i: number, answers: (string | null)[], v: Verdict): boolean {
  if (b.fields[i]?.kind === 'choice') return true;
  return missingIn({ prompt: '', criteria: [criterion(b, i, answers)] }, answers[i] ?? '', v).length === 0;
}

/** `v` null: không gọi được AI nên chỉ dòng có quy tắc cố định được chấm, dòng khác ghi là chưa chấm. */
export function applyForm(b: FormBody, s: FormState, answers: string[], v: Verdict | null): FormState {
  requireFresh(s);
  if (answers.length !== b.fields.length) throw new GradingError('Thiếu dòng.');
  const clean = b.fields.map((f, i) => checkedAnswer(f, answers[i]));
  const unchecked = v ? [] : clean.flatMap((_, i) => (b.fields[i]?.kind === 'text' && !criterion(b, i, clean).fixed ? [i] : []));
  const verdict = v ?? { praise: null, criteria: [], tips: [] };
  return { ...submitFirst(clean, clean.map((_, i) => unchecked.includes(i) || met(b, i, clean, verdict))), kept: [], unchecked };
}

export function planFormRepair(b: FormBody, s: FormState, item: number, answer: string): RubricAsk {
  requireCurrent(s, item);
  if ((s.tries[item] ?? 0) >= MAX_CHECKS) throw new GradingError('Đã hết lần sửa.');
  const last = s.last.map((x, i) => (i === item ? checkedAnswer(b.fields[item] as Field, answer) : x));
  return askFor(unitOf(b, [item], last), joined(b, [item], last), { maxTips: 1 });
}

export function applyFormRepair(b: FormBody, s: FormState, item: number, answer: string, v: Verdict): { state: FormState; ok: boolean } {
  requireCurrent(s, item);
  const a = checkedAnswer(b.fields[item] as Field, answer);
  const last = s.last.map((x, i) => (i === item ? a : x));
  const ok = met(b, item, last, v);
  return { state: submitRepair<string, FormState>(s, item, a, ok), ok };
}

export function keepForm(s: FormState, item: number): FormState {
  requireCurrent(s, item);
  return { ...s, queue: s.queue.slice(1), kept: [...s.kept, item] };
}

function hintOf(b: FormBody, s: FormState, i: number, texts: Record<string, string>): Hint {
  const f = b.fields[i] as Field;
  const say = (key: string, vars: Record<string, string | number>) => fillText(texts[key] ?? '', vars);
  if (f.count) return [say('form.count1', { count: f.count }), f.correction?.en ?? '', f.correction?.vi ?? ''];
  if (f.role === 'fact' || f.role === 'activity') {
    const k = f.role === 'fact' ? 'fact' : 'act';
    const vars = { school: schoolOf(b, s.last) };
    return [say(`form.${k}1`, vars), say(`form.${k}2`, vars), say(`form.${k}3`, vars)];
  }
  return [f.correction?.en ?? '', '', f.correction?.vi ?? ''];
}

export function stepForm(b: FormBody, s: FormState, t: FormStepTexts): (RepairStep & { canRetry: boolean }) | null {
  const i = s.queue[0];
  if (i === undefined) return null;
  const tryNo = (s.tries[i] as number) + 1;
  const fallback = [t.texts['form.hint1'] ?? '', t.texts['form.hint2'] ?? '', t.texts['form.hint3'] ?? ''] as const;
  return {
    item: i,
    n: i + 1,
    tryNo,
    order: s.repairTotal - s.queue.length + 1,
    count: s.repairTotal,
    locked: [],
    canRetry: tryNo <= MAX_CHECKS,
    ...hintFor(tryNo, hintOf(b, s, i, t.texts), undefined, fallback, t.viFromTry),
  };
}

export function finishForm(b: FormBody, s: FormState) {
  if (!isDone(s)) throw new GradingError('Bài chưa xong.');
  const labelOf = (i: number): RubricLabel => (s.kept.includes(i) ? 'kept' : s.unchecked.includes(i) ? 'notChecked' : s.tries[i] === 1 ? 'ready' : 'improved');
  const items = b.fields.map((f, i) => ({ n: i + 1, answer: s.last[i] ?? null, tries: s.tries[i] as number, label: labelOf(i), prompt: f.label }));
  return { kind: 'open' as const, items, firstCount: items.filter((x) => x.label === 'ready').length, total: items.length };
}
