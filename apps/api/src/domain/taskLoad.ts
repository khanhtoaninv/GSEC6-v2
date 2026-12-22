// Đọc bài cho Admin: mọi Task kèm phiên bản mới nhất, kiểm theo Spec 13.3 và quy tắc cặp liên kết (13.1a).
import { checkTask, type Issue, type Partner, type TaskDoc } from '@gsec/content/private';
import { and, asc, eq, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { AppEnvName } from '../env';
import type { Db } from './db';
import { fromStored, type StoredContent } from './links';

export type TaskRecord = typeof schema.task.$inferSelect;
export type VersionRecord = typeof schema.taskVersion.$inferSelect;
export interface Entry {
  task: TaskRecord;
  /** Phiên bản mới nhất, kể cả bản nháp. */
  version: VersionRecord | null;
}

/** Mọi Task (kể cả đã ẩn) theo Task ID; tra theo id. Kho có vài trăm bài nên đọc một lần cho mọi phép kiểm. */
export async function loadShelf(db: Db): Promise<Map<string, Entry>> {
  const rows = await db
    .select({ task: schema.task, version: schema.taskVersion })
    .from(schema.task)
    .leftJoin(
      schema.taskVersion,
      and(eq(schema.taskVersion.taskId, schema.task.id), eq(schema.taskVersion.version, sql`(SELECT max(v.version) FROM task_version v WHERE v.task_id = ${schema.task.id})`)),
    )
    .orderBy(asc(schema.task.code));
  return new Map(rows.map((r) => [r.task.id, r]));
}
export type Shelf = Awaited<ReturnType<typeof loadShelf>>;

export const contentOf = (e: Entry | undefined) => e?.version?.content as StoredContent | undefined;
export const codeById = (shelf: Shelf) => new Map([...shelf].map(([id, e]) => [id, e.task.code]));
export const idByCode = (shelf: Shelf) => new Map([...shelf].map(([id, e]) => [e.task.code, id]));
export const isLive = (e: Entry | undefined) => e !== undefined && e.task.status === 'published' && e.task.archivedAt === null;

export function docOf(shelf: Shelf, e: Entry): TaskDoc | null {
  const content = contentOf(e);
  return content ? fromStored(e.task.code, content, codeById(shelf)) : null;
}

/** Các mã nối với bài này: mã nó lưu cho, mã nó lấy từ, và mã khai liên kết về nó. */
export function partnersOf(shelf: Shelf, id: string): Partner[] {
  const own = contentOf(shelf.get(id))?.link;
  const out: Partner[] = [];
  for (const [otherId, e] of shelf) {
    if (otherId === id) continue;
    const link = contentOf(e)?.link;
    const add = (role: Partner['role'], linksBack: boolean) =>
      out.push({
        role,
        id: otherId,
        code: e.task.code,
        title: e.task.title,
        status: e.task.status,
        version: e.version?.version ?? 0,
        draft: e.version?.publishedAt === null,
        needsReview: e.task.needsReview,
        linksBack,
      });
    if (own?.saveFor === otherId || link?.from === id) add('target', link?.from === id);
    if (own?.from === otherId || link?.saveFor === id) add('source', link?.saveFor === id);
  }
  return out;
}

/** Mã lấy bài từ mã này; hai đầu chỉ cần một đầu khai liên kết là tính. */
export const receiversOf = (shelf: Shelf, id: string) => partnersOf(shelf, id).filter((p) => p.role === 'target');

/**
 * Việc cần sửa trước khi xuất bản. Mã nhận không xuất bản trước mã nguồn, trừ khi xuất bản cùng lúc (`together`).
 */
export function issuesOf(shelf: Shelf, e: Entry, target: AppEnvName, together?: string): Issue[] {
  const doc = docOf(shelf, e);
  if (!doc) return [{ level: 'error', path: '', message: 'Chưa có phiên bản nội dung.' }];
  const issues = [...checkTask(doc, { codes: new Set(idByCode(shelf).keys()), target }).issues];
  const from = contentOf(e)?.link?.from;
  if (from !== undefined && from !== together && shelf.has(from) && !isLive(shelf.get(from))) {
    issues.push({ level: 'block', path: 'link.from', message: `Mã nguồn ${doc.link?.from} chưa xuất bản.` });
  }
  return issues;
}
