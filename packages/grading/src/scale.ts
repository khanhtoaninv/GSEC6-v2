// Chấm Thang điểm của Nói theo mẫu (Spec 7.1, 8.4; Kế hoạch v2 12.3 bước 3.5): so điểm phát âm với ngưỡng theo tên đơn vị,
// mẹo âm theo từ yếu. Chữ luyện đọc chỉ có trong card kết thúc.
import { fillText, type UnitStep } from '@gsec/content';
import { GradingError } from './errors';
import { hintFor } from './hints';
import { tryLabel } from './labels';
import type { StepTexts } from './ladder';
import { EXIT_AFTER } from './softKey';

export interface ScaleBody {
  unitName: string;
  focusLabel: string;
  units: { text: string; focus: string[]; vi?: string | undefined; sim?: { score?: number | undefined; weak?: string[] | undefined } | undefined }[];
  tips: Record<string, string>;
}
/** Điểm một lần đọc do dịch vụ trả về. */
export interface Reading {
  score: number;
  weak: string[];
  simulated: boolean;
}
export interface ScaleState {
  at: number;
  log: Reading[][];
  /** Đơn vị đã Move on (đọc chưa đạt, hoặc chưa chấm được). */
  moved: number[];
}

const DEFAULT_PASS = 70;

export const initScale = (b: ScaleBody): ScaleState => ({ at: 0, log: b.units.map(() => []), moved: [] });

/** Ngưỡng đạt theo tên đơn vị (Word, Sentence, Line). */
export function passOf(b: ScaleBody, params: Record<string, unknown>): number {
  const pass = (params.pass ?? {}) as Record<string, number | undefined>;
  return pass[b.unitName] ?? pass.default ?? DEFAULT_PASS;
}

function current(b: ScaleBody, s: ScaleState, item: number) {
  const u = b.units[item];
  if (item !== s.at || !u) throw new GradingError('Không phải đơn vị đang làm.');
  return u;
}

/** Thứ cần gửi dịch vụ chấm phát âm cho đơn vị đang làm. */
export function planReading(b: ScaleBody, s: ScaleState, item: number) {
  const u = current(b, s, item);
  return { reference: u.text, sim: u.sim, retry: s.log[item]?.length ?? 0 };
}

export function applyReading(b: ScaleBody, s: ScaleState, item: number, r: Reading, pass: number): { state: ScaleState; ok: boolean; score: number } {
  current(b, s, item);
  // Làm tròn trước khi so: số học sinh thấy phải khớp với đạt hay chưa.
  const score = Math.round(r.score);
  const ok = score >= pass;
  const log = s.log.map((l, i) => (i === item ? [...l, { ...r, score }] : l));
  return { state: { ...s, at: ok ? item + 1 : item, log }, ok, score };
}

/** Move on: từ lần đọc chưa đạt thứ ba, hoặc ngay lập tức khi App báo không chấm được (Q4 của GĐ3). */
export function moveOnScale(b: ScaleBody, s: ScaleState, item: number, unchecked: boolean): ScaleState {
  current(b, s, item);
  if (!unchecked && (s.log[item]?.length ?? 0) < EXIT_AFTER) throw new GradingError('Chưa được bỏ qua.');
  return { ...s, at: item + 1, moved: [...s.moved, item] };
}

export const scaleDone = (s: ScaleState) => s.at === s.log.length;

/** Bỏ qua mà chưa có điểm nào thì là "chưa chấm", không phải "chưa đạt". */
export function scaleLabel(s: ScaleState, i: number) {
  const reads = s.log[i]?.length ?? 0;
  if (s.moved.includes(i)) return reads ? ('practise' as const) : ('notChecked' as const);
  return tryLabel(reads);
}
/** Điểm của đơn vị: lần đọc tốt nhất. */
export const bestScore = (s: ScaleState, i: number) => (s.log[i]?.length ? Math.max(...s.log[i].map((r) => r.score)) : undefined);

/** Mẹo của người soạn cho từ yếu đầu tiên có mẹo; đơn vị chỉ một từ trọng tâm thì lấy mẹo của từ đó. */
function tipFor(b: ScaleBody, item: number, weak: string[]): string {
  const tips = new Map(Object.entries(b.tips).map(([w, tip]) => [w.toLowerCase(), tip]));
  const focus = b.units[item]?.focus ?? [];
  const words = [...weak, ...(focus.length === 1 ? focus : [])];
  return words.map((w) => tips.get(w.toLowerCase())).find(Boolean) ?? '';
}

export function stepScale(b: ScaleBody, s: ScaleState, t: StepTexts): UnitStep | null {
  const reads = s.log[s.at] ?? [];
  if (reads.length === 0) return null;
  const vars = { focus: b.focusLabel, noun: b.unitName.toLowerCase() };
  const fallback = t.fallback.map((x) => fillText(x, vars)) as [string, string, string];
  const hint = hintFor(reads.length + 1, [tipFor(b, s.at, reads.at(-1)?.weak ?? []), '', b.units[s.at]?.vi ?? ''], undefined, fallback, t.viFromTry);
  return { item: s.at, n: s.at + 1, tryNo: reads.length + 1, exit: reads.length >= EXIT_AFTER, ...hint };
}

export function finishScale(b: ScaleBody, s: ScaleState) {
  if (!scaleDone(s)) throw new GradingError('Bài chưa xong.');
  const items = b.units.map((u, i) => {
    const score = bestScore(s, i);
    return { n: i + 1, answer: null, tries: s.log[i]?.length ?? 0, label: scaleLabel(s, i), fullLine: u.text, ...(score === undefined ? {} : { score }) };
  });
  const scores = items.flatMap((x) => (x.score === undefined ? [] : [x.score]));
  return {
    kind: 'scale' as const,
    items,
    firstCount: items.filter((x) => x.label === 'first').length,
    total: items.length,
    ...(scores.length ? { average: Math.round(scores.reduce((a, x) => a + x, 0) / scores.length) } : {}),
    ...(s.log.flat().some((r) => r.simulated) ? { simulated: true } : {}),
  };
}
