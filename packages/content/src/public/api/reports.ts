// Hợp đồng API báo cáo Lesson và Unit (Spec 10.3): học sinh và giáo viên dùng chung một hình.
import { z } from 'zod';
import { SKILLS } from '../skills';
import { Grade, ResultSummary } from './classes';

const int = z.number().int();

/** Mốc số mã đã làm xong được huy hiệu (Spec 12). */
export const MILESTONES = [1, 5, 10] as const;

export const Report = z.object({
  kind: z.enum(['lesson', 'unit']),
  /** Mã báo cáo: `G UU L 0` hoặc `G UU 0 0`. */
  code: z.string(),
  grade: Grade,
  unit: int,
  unitName: z.string().nullable(),
  /** null ở báo cáo Unit. */
  lesson: int.nullable(),
  lessonTitle: z.string().nullable(),
  /** Số mã bắt buộc đã xong và tổng số (mã `optional` không tính, Spec 10.2). */
  done: int,
  total: int,
  complete: z.boolean(),
  /** Mọi Lesson của Unit. */
  lessons: z.array(z.object({ lesson: int, title: z.string().nullable(), code: z.string(), done: int, total: int, complete: z.boolean() })),
  /** Từng mã với kết quả lượt xong gần nhất; bản Unit của học sinh để trống. */
  tasks: z.array(z.object({ code: z.string(), title: z.string(), lesson: int, optional: z.boolean(), runs: int, result: ResultSummary.nullable() })),
  strengths: z.array(z.enum(SKILLS)),
  /** Mã nên làm lại, cần chú ý nhất đứng trước. */
  review: z.array(z.object({ code: z.string(), title: z.string() })),
  /** Mốc số mã đã đạt, tính trên mọi bài. */
  milestones: z.array(int),
  /** Số ngày học liên tiếp tới hôm nay hoặc hôm qua. */
  streak: int,
});
export type Report = z.infer<typeof Report>;
