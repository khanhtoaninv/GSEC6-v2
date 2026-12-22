// Tạo nhanh lượt đã xong trong D1 thử, không phải làm từng câu qua API.
import { desc, eq } from 'drizzle-orm';
import * as schema from '../../src/db/schema';
import type { Harness } from './api';
import { docOf } from './api';

export async function finishDirect(h: Harness, studentId: string, code: string, opts: { at?: number; labels?: string[]; result?: unknown; status?: 'finished' | 'abandoned' | 'open' } = {}) {
  const task = await h.db.query.task.findFirst({ where: eq(schema.task.code, code) });
  const version = await h.db.query.taskVersion.findFirst({ where: eq(schema.taskVersion.taskId, task?.id as string), orderBy: desc(schema.taskVersion.version) });
  const form = await h.db.query.taskFormVersion.findFirst({ where: eq(schema.taskFormVersion.formId, task?.formId as string) });
  const id = crypto.randomUUID();
  const at = opts.at ?? Date.now();
  const labels = opts.labels ?? ['first', 'first', 'first'];
  await h.db.insert(schema.attempt).values({
    id,
    studentId,
    taskVersionId: version?.id as string,
    formVersionId: form?.id as string,
    status: opts.status ?? 'finished',
    result: opts.result ?? { kind: 'scored', firstCount: labels.filter((l) => l === 'first').length, total: labels.length },
    startedAt: at,
    finishedAt: at,
  });
  for (const [i, label] of labels.entries()) {
    await h.db.insert(schema.attemptUnit).values({ id: crypto.randomUUID(), attemptId: id, unitIndex: i, answers: { first: 'x', final: 'x' }, tries: 1, label });
  }
  return id;
}

/** Làm đúng hết 60113 qua API, trả card kết thúc. */
export async function do60113(h: Harness, cookie: string) {
  const items = (docOf('60113').body as { items: { key: string }[] }).items;
  const id = (await h.call('POST', '/api/attempts', { cookie, body: { code: '60113' } })).json.attemptId as string;
  return (await h.call('POST', `/api/attempts/${id}/first`, { cookie, body: { answers: items.map((i) => i.key) } })).json.finish;
}

/** Các mã còn lại của Lesson 1 ngoài 60113. */
export const LESSON_1 = ['60111', '60112', '60114', '60115', '60116'];
