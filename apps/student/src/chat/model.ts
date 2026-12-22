// Mô hình luồng chat (Spec 4): tin Coach, tin học sinh, hàng chip, card bài, dòng thu gọn.
import type { PublicTask, Report, Resume, Source } from '@gsec/content';

export type ChipAction =
  | { kind: 'switch'; code: string }
  | { kind: 'keep' }
  | { kind: 'restart'; code: string }
  | { kind: 'open'; code: string }
  /** Làm tiếp bài dở của lần mở App trước. */
  | { kind: 'resume'; code: string }
  | { kind: 'report'; code: string }
  | { kind: 'keypad' }
  | { kind: 'classes' };

export interface ChipSpec {
  id: string;
  label: string;
  icon?: 'keyboard' | 'arrow';
  aria?: string;
  newRow?: boolean;
  action: ChipAction;
}

export type Item =
  | { id: string; kind: 'coach'; text: string; vi?: string | undefined }
  | { id: string; kind: 'me'; text: string }
  | { id: string; kind: 'chips'; chips: ChipSpec[]; chosen: string | null }
  | {
      id: string;
      kind: 'task';
      code: string;
      title: string;
      task: PublicTask;
      texts: Record<string, string>;
      params: Record<string, unknown>;
      /** Card nguồn của Study with AI. */
      source?: Source | undefined;
      aiSimulated?: boolean | undefined;
      attemptId: string;
      /** Phần đã nộp khi mở tiếp bài làm dở. */
      resume?: Resume | undefined;
      /** Lần mở thứ mấy (Reset dựng lại module). */
      run: number;
      done: boolean;
    }
  | { id: string; kind: 'line'; text: string; done: boolean }
  | { id: string; kind: 'report'; report: Report }
  | { id: string; kind: 'lessonDone'; lesson: number; report: string };

export type TaskItem = Extract<Item, { kind: 'task' }>;

let seq = 0;
export const newId = () => `m${++seq}`;

/** Bài đang làm dở (card bài cuối cùng còn mở và chưa xong). */
export function activeTask(items: Item[]): TaskItem | null {
  const t = items.findLast((i): i is TaskItem => i.kind === 'task');
  return t && !t.done ? t : null;
}

/** Mở mã khác: card cũ thu thành một dòng "✓ … complete" hoặc "… · not finished" (Spec 4.2). */
export function collapseTasks(items: Item[], texts: { done: (code: string) => string; notDone: (code: string) => string }): Item[] {
  return items.map((i) => (i.kind === 'task' ? { id: i.id, kind: 'line', done: i.done, text: i.done ? texts.done(i.code) : texts.notDone(i.code) } : i));
}

/** Chip chưa chọn ở các hàng cũ bị khóa khi có tin mới (chỉ hàng chip cuối còn bấm được). */
export function closeOldChips(items: Item[]): Item[] {
  return items.map((i) => (i.kind === 'chips' && i.chosen === null ? { ...i, chosen: '' } : i));
}
