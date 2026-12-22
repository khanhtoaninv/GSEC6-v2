// Thứ mọi ô nhập cần biết ngoài giá trị của mình: thân bài đang soạn, lỗi kiểm, và nơi tải audio.
import { PLACEHOLDER } from '@gsec/content';
import type { Issue } from '@gsec/content/private';
import type { Api } from '../../../app/apiClient';

export type Obj = Record<string, unknown>;

export interface Env {
  api: Api;
  /** Thân bài, để lấy danh sách cho ô chọn đáp án. */
  body: Obj;
  issues: Issue[];
  /** Bài đã có trong Kho Task; bài đang tạo thì null và chưa tải audio được. */
  taskId: string | null;
}

export const joinPath = (a: string, b: string) => (a && b ? `${a}.${b}` : a || b);

/** Lỗi của đúng ô này, hoặc của mọi chỗ nằm trong nó. */
export const issuesAt = (env: Env, path: string, deep = true) => env.issues.filter((i) => i.path === path || (deep && i.path.startsWith(`${path}.`)));

/** Ô bắt buộc chưa nhập lưu "…": trên màn hình là ô trống. */
export const shown = (v: unknown) => (typeof v === 'string' && v !== PLACEHOLDER ? v : '');
export const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
/** Các mục đã nhập của một danh sách. */
export const typed = (v: unknown) => strings(v).filter((x) => x !== PLACEHOLDER);
