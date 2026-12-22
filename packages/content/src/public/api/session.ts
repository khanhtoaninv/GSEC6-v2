// Hợp đồng API tài khoản, phiên và danh sách bài.
import { z } from 'zod';
import { PublicTask } from '../task';
import { Resume } from './attempt';

export const Role = z.enum(['student', 'teacher', 'admin']);

export const Me = z.object({
  id: z.string(),
  username: z.string(),
  role: Role,
  displayName: z.string().nullable(),
  mustChangePassword: z.boolean(),
  /** Admin ở staging/production cần bật TOTP trước khi dùng công cụ quản trị. */
  totpRequired: z.boolean(),
  /** Câu Coach chung Admin đã sửa ở Cấu hình (chỉ các câu khác mặc định). */
  chatTexts: z.record(z.string(), z.string()).optional(),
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

/** Card nguồn của Study with AI (Spec 3.3): bài học sinh đã lưu ở mã nguồn, hoặc ghi chú mẫu ("Demo notes"). */
export const Source = z.object({
  /** Mã nguồn; null khi mã đó không còn trong Kho Task. */
  code: z.string().nullable(),
  saved: z.boolean(),
  lines: z.array(z.object({ label: z.string().optional(), text: z.string() })),
});
export type Source = z.infer<typeof Source>;

/** Bài chạy được: bản công khai kèm chữ và tham số đã ghép. */
export const ReadyTask = z.object({
  status: z.literal('ready'),
  task: PublicTask,
  texts: z.record(z.string(), z.string()),
  params: z.record(z.string(), z.unknown()),
  source: Source.optional(),
  /** AI chấm bài này đang là bản giả lập (chữ nhỏ "AI is simulated"). */
  aiSimulated: z.boolean().optional(),
});
export type ReadyTask = z.infer<typeof ReadyTask>;

/** Mở một mã: bài chạy được, hoặc dạng chưa có ở bản App này (`later`). */
export const OpenTask = z.discriminatedUnion('status', [
  ReadyTask,
  z.object({ status: z.literal('later'), code: z.string(), title: z.string() }),
]);
export type OpenTask = z.infer<typeof OpenTask>;

/** `reset`: học sinh bấm Reset, bài đã lưu cho mã sau bị xóa (Spec 3.3). */
export const StartRequest = z.object({ code: z.string().regex(/^\d{5}$/), reset: z.boolean().default(false) });
export const StartAttempt = z.object({ attemptId: z.string() });

/** Lượt làm dở để mở tiếp khi vào lại App (Spec 4.5); chưa nộp gì hoặc không có thì null. */
export const CurrentAttempt = z.object({
  attempt: z.object({ attemptId: z.string(), open: ReadyTask, progress: Resume }).nullable(),
});
export type CurrentAttempt = z.infer<typeof CurrentAttempt>;
