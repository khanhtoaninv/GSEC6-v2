// Các phần của trình soạn và cách nhảy tới một phần hay một ô (Kế hoạch v2 12.7, D1.4, D3.3). Ô nào gắn được với lỗi kiểm thì mang
// thuộc tính `data-path` là đường dẫn của nó trong bài; ô ghép giữ nhiều trường thì ghi nhiều đường dẫn, cách nhau bằng dấu cách.
import { FORM_EDITORS, correctionSlots, type Issue, type TaskDoc } from '@gsec/content/private';

export const PART_NAMES = {
  common: 'Thông tin chung',
  body: 'Nội dung',
  audio: 'Audio',
  fixes: 'Lời sửa',
  links: 'Liên kết',
  own: 'Chữ riêng',
  assumed: 'Giả định',
  manage: 'Quản lý',
} as const;
export type PartId = keyof typeof PART_NAMES;

/** Các phần có trong biểu mẫu của bài này. Bài đang tạo chưa có phần Quản lý. */
export function partsOf(doc: TaskDoc, saved: boolean): PartId[] {
  const has: Partial<Record<PartId, boolean>> = { audio: FORM_EDITORS[doc.form].fields.some((f) => f.kind === 'audio'), fixes: correctionSlots(doc).length > 0, manage: saved };
  return (Object.keys(PART_NAMES) as PartId[]).filter((id) => has[id] ?? true);
}

/** Phần chứa ô của một lỗi. */
export function partOf(path: string): PartId {
  if (/\.correction(\.|$)/.test(path)) return 'fixes';
  if (/^body\.audio(\.|$)/.test(path)) return 'audio';
  const roots: Record<string, PartId> = { body: 'body', link: 'links', overrides: 'own', provisional: 'assumed', code: 'manage' };
  return roots[path.split('.')[0] ?? ''] ?? 'common';
}

export function issuesByPart(issues: readonly Issue[]): Partial<Record<PartId, number>> {
  const out: Partial<Record<PartId, number>> = {};
  for (const i of issues) out[partOf(i.path)] = (out[partOf(i.path)] ?? 0) + 1;
  return out;
}

/** Đường dẫn gần nhất với `want`: đúng ô, rồi tới ô chứa nó (dài nhất), rồi tới ô đầu tiên nằm trong nó. */
export function nearestPath(paths: readonly string[], want: string): string | null {
  if (paths.includes(want)) return want;
  const around = paths.filter((p) => p !== '' && want.startsWith(`${p}.`)).sort((a, b) => b.length - a.length);
  return around[0] ?? paths.find((p) => p.startsWith(`${want}.`)) ?? null;
}

function show(el: HTMLElement, block: ScrollLogicalPosition): void {
  for (let d = el.closest('details'); d; d = d.parentElement?.closest('details') ?? null) d.open = true;
  // Phần chỉ gồm một khối gấp thì mở luôn khối đó.
  const inner = el.querySelector<HTMLDetailsElement>(':scope > details');
  if (inner) inner.open = true;
  el.scrollIntoView({ block });
}

/** Cuộn tới ô và đặt con trỏ vào đó; khối đang gấp thì mở ra. */
export function jumpToField(path: string): void {
  const fields = [...document.querySelectorAll<HTMLElement>('[data-path]')].map((el) => ({ el, paths: (el.dataset.path ?? '').split(' ') }));
  const best = nearestPath(
    fields.flatMap((f) => f.paths),
    path,
  );
  const el = fields.find((f) => best !== null && f.paths.includes(best))?.el;
  if (!el) return jumpToPart(partOf(path));
  show(el, 'center');
  const target = el.querySelector<HTMLElement>('input:not([disabled]), textarea, select') ?? el.querySelector<HTMLElement>('button:not([disabled])');
  target?.focus({ preventScroll: true });
}

export function jumpToPart(id: PartId): void {
  const el = document.getElementById(`part-${id}`);
  if (!el) return;
  show(el, 'start');
  el.focus({ preventScroll: true });
}
