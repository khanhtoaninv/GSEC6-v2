// Hợp đồng API tài khoản, phiên và danh sách bài.
import { z } from 'zod';
import { PublicTask } from '../task';

export const Role = z.enum(['student', 'teacher', 'admin']);

export const Me = z.object({
  id: z.string(),
  username: z.string(),
  role: Role,
  displayName: z.string().nullable(),
  mustChangePassword: z.boolean(),
  /** Admin ở staging/production cần bật TOTP trước khi dùng công cụ quản trị. */
  totpRequired: z.boolean(),
});
export type Me = z.infer<typeof Me>;

export const LoginRequest = z.object({
  login: z.string().min(1).max(120),
  password: z.string().min(1).max(200),
  totp: z.string().regex(/^\d{6}$/).optional(),
});
export const ChangePasswordRequest = z.object({
  current: z.string().min(1).max(200),
  next: z.string().min(1).max(200),
});

export const TaskListItem = z.object({
  code: z.string(),
  title: z.string(),
  unit: z.number().int(),
  lesson: z.number().int(),
  taskNo: z.number().int(),
  done: z.boolean(),
});
export const TaskList = z.object({
  grade: z.number().int(),
  unit: z.number().int(),
  unitName: z.string().nullable(),
  tasks: z.array(TaskListItem),
});
export type TaskList = z.infer<typeof TaskList>;

/** Mở một mã: bài chạy được, hoặc dạng chưa có ở bản App này (`later`). */
export const OpenTask = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('ready'),
    task: PublicTask,
    texts: z.record(z.string(), z.string()),
    params: z.record(z.string(), z.unknown()),
  }),
  z.object({ status: z.literal('later'), code: z.string(), title: z.string() }),
]);
export type OpenTask = z.infer<typeof OpenTask>;

export const StartAttempt = z.object({ attemptId: z.string() });
