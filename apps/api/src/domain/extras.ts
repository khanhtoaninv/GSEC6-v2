// Kho nội dung phụ (Spec 13.1 mục 4): gom từ phiên bản mới nhất của mọi bài chưa ẩn, chỉ để xem.
import { extrasOf, type ExtraTask } from '@gsec/content/private';
import type { Db } from './db';
import { docOf, loadShelf } from './taskLoad';

export async function listExtras(db: Db): Promise<ExtraTask[]> {
  const shelf = await loadShelf(db);
  return [...shelf.values()].flatMap((e) => {
    const doc = e.task.archivedAt === null ? docOf(shelf, e) : null;
    const extras = doc ? extrasOf(doc) : [];
    return doc && extras.length ? [{ id: e.task.id, code: e.task.code, title: doc.title, extras }] : [];
  });
}
