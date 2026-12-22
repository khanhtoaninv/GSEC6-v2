// Khung chung của mọi route chấm bài: tải lượt đang mở, chọn bộ chấm, đổi lỗi thành mã HTTP, kết thúc lượt.
import { lessonReportCode } from '@gsec/codes';
import { GradingError, graderFor, type Grader, type RubricAsk } from '@gsec/grading';
import type { Context } from 'hono';
import { ConflictError, finishAttempt, loadAttempt, nextCode, saveState } from '../domain/learning';
import { completesLesson } from '../domain/lessons';
import { lessonNotice } from '../domain/notifications';
import { finishCard, savedLines, type Ended, type Outcome, type Play } from '../domain/play';
import { QuotaError, ServiceError, anonIdOf, judge, type ServiceCtx } from '../domain/services';
import type { AppEnv } from '../env';
import { apiError } from '../security/errors';

export type Loaded = NonNullable<Awaited<ReturnType<typeof loadAttempt>>>;

/** Kết thúc lượt: ghi kết quả, trả card kết thúc. */
export async function finishWith(c: Context<AppEnv>, l: Loaded, { core, units }: Ended) {
  const db = c.get('db');
  const { task } = l;
  const next = await nextCode(db, task);
  const lessonDone = await completesLesson(db, l.attempt.studentId, task);
  const lesson = lessonDone ? { lessonDone: { lesson: task.lesson, report: lessonReportCode(task.grade, task.unitNo, task.lesson) } } : {};
  const finish = finishCard(l.doc, core, { next, unitDone: next === null, ...lesson });
  const { kind, firstCount, total, average, criteria } = core;
  const result = kind === 'saved' ? { kind, choice: core.choice } : { kind, firstCount, total, ...(average === undefined ? {} : { average }), ...(criteria ? { criteria } : {}) };
  const notice = lessonDone ? await lessonNotice(db, l.attempt.studentId, task) : [];
  const lines = savedLines(l.doc, core);
  await finishAttempt(db, l.attempt, result, units, lines.length ? { studentId: l.attempt.studentId, taskId: task.id, lines } : undefined, notice);
  return finish;
}

export const playOf = (l: Loaded): Play => ({ doc: l.doc, texts: l.texts, params: l.params, state: l.attempt.state });

/** Ghi một bước: xong bài thì kết thúc lượt, chưa xong thì lưu trạng thái. */
export async function settle(c: Context<AppEnv>, l: Loaded, o: Outcome) {
  const finish = o.end ? await finishWith(c, l, o.end) : null;
  if (!o.end) await saveState(c.get('db'), l.attempt, o.state);
  return { ...o.reply, finish };
}

export const serviceCtx = (c: Context<AppEnv>): ServiceCtx => ({ db: c.get('db'), limiter: c.env.LIMITER, userId: c.get('user')?.id as string });

/** Hỏi AI cho lượt đang làm; lỗi dịch vụ và hết hạn mức do `withGrader` đổi thành 503, 429. */
export const askJudge = async (c: Context<AppEnv>, l: Loaded, ask: RubricAsk) => judge(serviceCtx(c), { anonId: await anonIdOf(l.attempt.id), taskId: l.task.id }, ask);

/** Tải lượt đang mở của chính học sinh, chỉ khi dạng bài thuộc khuôn của route; chấm sai thể thức trả 400,
 * lượt vừa bị yêu cầu khác ghi trả 409. */
export async function withGrader<F extends Grader['flow']>(
  c: Context<AppEnv>,
  flows: readonly F[],
  run: (l: Loaded, g: Extract<Grader, { flow: F }>) => Promise<Response>,
): Promise<Response> {
  const l = await loadAttempt(c.get('db'), c.req.param('id') as string, c.get('user')?.id as string);
  const g = l && graderFor(l.doc.form);
  if (!l || !g || !(flows as readonly string[]).includes(g.flow)) return apiError(c, 404, 'not_found');
  try {
    return await run(l, g as Extract<Grader, { flow: F }>);
  } catch (e) {
    if (e instanceof GradingError) return apiError(c, 400, 'invalid');
    if (e instanceof ConflictError) return apiError(c, 409, 'conflict');
    if (e instanceof QuotaError) return apiError(c, 429, 'rate_limited');
    if (e instanceof ServiceError) return apiError(c, 503, 'service_down');
    throw e;
  }
}
