// Dữ liệu liên kết giữa hai mã (Spec 3.3): bài học sinh lưu ở mã nguồn làm card nguồn cho Study with AI.
import type { Source } from '@gsec/content';
import type { TaskDoc } from '@gsec/content/private';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import * as schema from '../db/schema';
import type { Db } from './db';

/** Hình của `stored_content.content`. */
const Saved = z.object({ lines: z.array(z.object({ label: z.string().optional(), text: z.string() })) });
export type SavedLine = z.infer<typeof Saved>['lines'][number];

/** Câu lệnh lưu bài, mỗi học sinh một bản cho mỗi mã nguồn; làm lại thì thay bản cũ. */
export function storeOps(db: Db, { studentId, taskId, lines }: { studentId: string; taskId: string; lines: SavedLine[] }, now: number) {
  const content = { lines };
  return [
    db
      .insert(schema.storedContent)
      .values({ id: crypto.randomUUID(), studentId, sourceTaskId: taskId, content, updatedAt: now })
      .onConflictDoUpdate({ target: [schema.storedContent.studentId, schema.storedContent.sourceTaskId], set: { content, updatedAt: now } }),
  ];
}

/** Tách "Nhãn: nội dung" ở dấu ": " cuối cùng, vì nhãn của 60154 cũng có dấu này. */
function splitLabel(note: string): SavedLine {
  const at = note.lastIndexOf(': ');
  return at < 0 ? { text: note } : { label: note.slice(0, at), text: note.slice(at + 2) };
}

/** Ghi chú mẫu của người soạn ("Demo notes"), khi học sinh chưa làm mã nguồn (D6). */
export function demoSource(doc: TaskDoc): Source | undefined {
  if (doc.form !== 'open.talk') return undefined;
  const { demoNotes, sourceStyle } = doc.body;
  return { code: doc.link?.from ?? null, saved: false, lines: demoNotes.map((n) => (sourceStyle === 'cards' ? splitLabel(n) : { text: n })) };
}

/** Card nguồn của bài có `link.from`: bản đã lưu của chính học sinh, chưa có thì ghi chú mẫu. */
export async function sourceOf(db: Db, studentId: string, doc: TaskDoc, fromId: string | undefined): Promise<Source | undefined> {
  const demo = demoSource(doc);
  if (!demo || fromId === undefined) return demo;
  const row = await db.query.storedContent.findFirst({ where: and(eq(schema.storedContent.studentId, studentId), eq(schema.storedContent.sourceTaskId, fromId)) });
  const saved = Saved.safeParse(row?.content);
  return saved.success ? { code: demo.code, saved: true, lines: saved.data.lines } : demo;
}
