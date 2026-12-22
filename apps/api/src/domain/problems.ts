// "Báo lỗi" của học sinh (Q6 của GĐ4): 500 ký tự, 5 lần mỗi ngày; Admin đọc và đánh dấu đã xử lý ở Giám sát.
import { ProblemApi } from '@gsec/content';
import { eq } from 'drizzle-orm';
import type { z } from 'zod';
import * as schema from '../db/schema';
import { dailyRule, limit, type Verdict } from '../security/limiter';
import { auditInsert } from './audit';
import type { Db } from './db';

/** Lưu một báo lỗi. Hết lượt trong ngày thì không lưu, `allowed` là false. */
export async function addProblem(db: Db, limiter: DurableObjectNamespace, userId: string, p: z.output<typeof ProblemApi.NewProblem>, now = Date.now()): Promise<Verdict> {
  const v = await limit(limiter, `problem:${userId}`, 'take', dailyRule(ProblemApi.PROBLEMS_PER_DAY), 1);
  if (v.allowed) await db.insert(schema.problemReport).values({ id: crypto.randomUUID(), userId, text: p.text, code: p.code, appVersion: p.version, createdAt: now });
  return v;
}

export async function setProblemDone(db: Db, id: string, done: boolean, actorId: string, now = Date.now()): Promise<boolean> {
  const row = await db.query.problemReport.findFirst({ where: eq(schema.problemReport.id, id) });
  if (!row) return false;
  await db.batch([
    db.update(schema.problemReport).set({ doneAt: done ? now : null }).where(eq(schema.problemReport.id, id)),
    auditInsert(db, { actorId, action: done ? 'problem.done' : 'problem.reopen', targetType: 'problem', targetId: id }, now),
  ]);
  return true;
}
