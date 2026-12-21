import type { TaskDoc } from '@gsec/content/private';

/**
 * Nội dung lưu trong `task_version.content` (ADR 0005): là tệp nội dung bỏ `code`,
 * và liên kết `saveFor`/`from` trỏ `task.id` thay cho mã 5 số. Đổi Task ID không phải sửa nội dung.
 */
export type StoredContent = Omit<TaskDoc, 'code'>;
type LinkKind = 'saveFor' | 'from';
const KINDS: LinkKind[] = ['saveFor', 'from'];

/** Đổi liên kết từ mã sang id. Mã chưa có trong Kho Task bị bỏ khỏi nội dung lưu và trả về để báo. */
export function toStored(doc: TaskDoc, idByCode: ReadonlyMap<string, string>): {
  content: StoredContent;
  unresolved: string[];
} {
  const { code: _code, link: _link, ...rest } = doc;
  const unresolved: string[] = [];
  if (!doc.link) return { content: rest, unresolved };
  const link: Partial<Record<LinkKind, string>> = {};
  for (const k of KINDS) {
    const target = doc.link[k];
    if (target === undefined) continue;
    const id = idByCode.get(target);
    if (id) link[k] = id;
    else unresolved.push(target);
  }
  const content = { ...rest } as StoredContent;
  if (Object.keys(link).length > 0) content.link = link;
  else delete content.link;
  return { content, unresolved };
}

/** Ghép lại tệp nội dung từ bản lưu: gắn mã hiện tại và đổi liên kết id → mã hiện tại. */
export function fromStored(
  code: string,
  content: StoredContent,
  codeById: ReadonlyMap<string, string>,
): TaskDoc {
  const doc = { ...content, code } as TaskDoc;
  if (content.link) {
    const link: Partial<Record<LinkKind, string>> = {};
    for (const k of KINDS) {
      const id = content.link[k];
      if (id !== undefined) link[k] = codeById.get(id) ?? id;
    }
    doc.link = link;
  }
  return doc;
}
