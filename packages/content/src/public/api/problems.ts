// Hợp đồng API "Báo lỗi" trong menu ☰ (Spec 10.4a; Q6 của GĐ4).
import { z } from 'zod';

export const PROBLEM_MAX = 500;
export const PROBLEMS_PER_DAY = 5;

export const NewProblem = z.object({
  text: z.string().trim().min(1).max(PROBLEM_MAX),
  /** Mã bài đang mở; null khi chưa mở bài nào. */
  code: z.string().regex(/^\d{5}$/).nullable(),
  /** Phiên bản App đang chạy trên máy học sinh. */
  version: z.string().max(20),
});
/** `left`: số lần còn gửi được trong ngày. */
export const ProblemSent = z.object({ left: z.number().int() });
