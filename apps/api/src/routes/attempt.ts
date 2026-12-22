// Khung chung của mọi route chấm bài: tải lượt đang mở, chọn bộ chấm, đổi lỗi thành mã HTTP, kết thúc lượt.
import { lessonReportCode } from '@gsec/codes';
import { AttemptApi } from '@gsec/content';
import { GradingError, graderFor, type FinishCore, type Grader, type RubricAsk, type UnitRecord } from '@gsec/grading';
import type { Context } from 'hono';
import { ConflictError, finishAttempt, loadAttempt, nextCode } from '../domain/learning';
import { completesLesson } from '../domain/lessons';
import { lessonNotice } from '../domain/notifications';
import { QuotaError, ServiceError, anonIdOf, judge, type ServiceCtx } from '../domain/services';
import type { AppEnv } from '../env';
import { apiError } from '../security/errors';

export type Loaded = NonNullable<Awaited<ReturnType<typeof loadAttempt>>>;
interface Audio {
  segments: { label: string; start: number; end: number; script?: string }[];
}

/** Kết thúc lượt: ghi kết quả, trả card kết thúc (lúc này mới có đáp án và script). */
export async function finishWith(c: Context<AppEnv>, l: Loaded, { core, units }: { core: FinishCore; units: UnitRecord[] }) {
  const audio = (l.doc.body as { audio?: Audio }).audio;
  // Audio mẫu của bài Nói theo mẫu không có script riêng: chữ luyện đọc đã nằm ở từng đơn vị.
  const script = audio?.segments.some((s) => s.script) && audio.segments.map((s) => ({ label: s.label, start: s.start, end: s.end, text: s.script ?? '' }));
  const db = c.get('db');
  const { task } = l;
  const next = await nextCode(db, task);
  const lessonDone = await completesLesson(db, l.attempt.studentId, task);
  const lesson = lessonDone ? { lessonDone: { lesson: task.lesson, report: lessonReportCode(task.grade, task.unitNo, task.lesson) } } : {};
  const lines = l.doc.link?.saveFor === undefined ? [] : core.items.flatMap((it) => (it.answer === null ? [] : [{ ...(it.prompt === undefined ? {} : { label: it.prompt }), text: it.answer }]));
  const saved = lines.length ? { saved: { count: lines.length, code: l.doc.link?.saveFor ?? null } } : {};
  const finish = AttemptApi.Finish.parse({ ...core, ...saved, ...(script ? { script } : {}), ...lesson, next, unitDone: next === null });
  const { kind, firstCount, total, average, criteria } = core;
  const result = kind === 'saved' ? { kind, choice: core.choice } : { kind, firstCount, total, ...(average === undefined ? {} : { average }), ...(criteria ? { criteria } : {}) };
  const notice = lessonDone ? await lessonNotice(db, l.attempt.studentId, task) : [];
  await finishAttempt(db, l.attempt, result, units, lines.length ? { studentId: l.attempt.studentId, taskId: task.id, lines } : undefined, notice);
  return finish;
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
