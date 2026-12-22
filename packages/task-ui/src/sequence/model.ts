// Logic thuần của khuôn Từng đơn vị phía App (Spec 5.5, 6.2): ô trên thanh tiến độ, cách nhập. Không có đáp án.
import type { TryLabel } from '@gsec/content';
import type { EntryMode, Mark, StripCell } from '@gsec/ui';

/** Đơn vị đã xong: câu trả lời đạt và nhãn lượt; bỏ qua (Move on) thì có câu mẫu thay câu của học sinh. */
export interface DoneUnit {
  answer: string;
  label: TryLabel;
  score?: number | undefined;
  example?: string | undefined;
  /** Câu Coach trả lời (60146). */
  reply?: string | undefined;
}

const MARK: Record<TryLabel, Mark> = { first: 'ok', second: 'fixed', third: 'fixed', fourthPlus: 'late', ready: 'ok', improved: 'fixed', kept: 'kept', practise: 'kept', notChecked: 'kept' };

/** Ô đã xong mang dấu và bấm được; ô đang làm viền hồng; ô chưa tới lượt nét đứt và khóa. */
export function unitCells(total: number, done: DoneUnit[], at: number, viewing: number | null, scored = false): StripCell[] {
  return Array.from({ length: total }, (_, i) => {
    const d = done[i];
    if (d) return { n: i + 1, mark: MARK[d.label], pressed: i === viewing, ...(scored && d.score !== undefined ? { text: String(d.score) } : {}) };
    return i === at ? { n: i + 1, mark: 'current' } : { n: i + 1, mark: 'pending', locked: true };
  });
}

/** Bấm một ô: ô đã xong thì xem lại, bấm lại chính ô đó hoặc ô đang làm thì quay về. */
export function nextViewing(done: DoneUnit[], viewing: number | null, i: number): number | null {
  return done[i] && i !== viewing ? i : null;
}

const isMode = (m: unknown): m is EntryMode => m === 'speak' || m === 'type';

/** Cách nhập của bài: dữ liệu bài thắng tham số Task Form; máy không có bộ ghi âm thì chỉ còn gõ. */
export function modesOf(body: { modes?: EntryMode[] | undefined }, params: Record<string, unknown>, canRecord: boolean): EntryMode[] {
  const all: unknown[] = body.modes ?? (Array.isArray(params.modes) ? params.modes : []);
  const modes = all.filter(isMode).filter((m) => canRecord || m !== 'speak');
  return modes.length ? modes : ['type'];
}

/** Cách nhập lúc mở bài: lần chọn gần nhất trên máy → mặc định của bài → mặc định của Task Form. */
export function firstMode(modes: EntryMode[], ...wanted: unknown[]): EntryMode {
  return wanted.filter(isMode).find((m) => modes.includes(m)) ?? (modes[0] as EntryMode);
}

const LETTER = /[\p{L}\p{N}]/u;

/**
 * Chữ giữ lại trong ô khi vùng nhập sang lượt mới mà học sinh đã gõ thêm trong lúc chờ máy chủ.
 * `before`: chữ trong ô lúc gửi. Cùng câu (bước sửa) thì giữ nguyên chữ đã sửa. Sang câu khác thì bỏ câu vừa gửi,
 * chỉ giữ phần gõ nối sau nó; sửa vài chữ ngay trong câu cũ thì không mang sang.
 */
export function carryOver(before: string, now: string, sameUnit: boolean): string {
  if (now === before) return '';
  if (sameUnit) return now;
  if (before.startsWith(now)) return '';
  if (!before || !now.startsWith(before)) return now;
  const rest = now.slice(before.length);
  if (LETTER.test(before.slice(-1)) && LETTER.test(rest.charAt(0))) return '';
  return rest.replace(/^[^\p{L}\p{N}]+/u, '');
}
