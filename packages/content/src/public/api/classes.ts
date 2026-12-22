// Hợp đồng API lớp học (Spec 10.4, 10.4a): dùng chung cho API, App học sinh và console.
import { z } from 'zod';
import { FinishCriterion, TryLabel } from './attempt';

const int = z.number().int();
export const Grade = int.min(6).max(9);

/* Phía học sinh */

/** Thẻ xem trước một lớp: đủ để học sinh nhận ra lớp của mình, không có mã lớp hay tên bạn. */
export const ClassCard = z.object({
  name: z.string(),
  grade: Grade,
  /** Tên giáo viên; null khi Admin chưa nhập. */
  teacher: z.string().nullable(),
  students: int,
});
export type ClassCard = z.infer<typeof ClassCard>;

/** inviteId: lời mời đang chờ của học sinh cho đúng lớp này, để màn không hiện một lớp hai lần. */
export const ClassPreview = ClassCard.extend({ joined: z.boolean(), inviteId: z.string().nullable() });
export type ClassPreview = z.infer<typeof ClassPreview>;

export const MyClasses = z.object({
  classes: z.array(ClassCard.extend({ id: z.string() })),
  invites: z.array(ClassCard.extend({ id: z.string() })),
});
export type MyClasses = z.infer<typeof MyClasses>;

export const ClassCodeRequest = z.object({ code: z.string().min(1).max(20) });

/* Phía giáo viên */

export const NewClass = z.object({
  name: z.string().trim().min(1).max(60),
  grade: Grade,
  /** Chỉ Admin dùng: tạo lớp cho giáo viên này. */
  teacherId: z.string().max(60).optional(),
});
export const GradeRequest = z.object({ grade: Grade });
export const InviteRequest = z.object({ username: z.string().trim().min(3).max(40) });

export const ClassSummary = ClassCard.extend({ id: z.string(), joinCode: z.string(), pending: int });
export type ClassSummary = z.infer<typeof ClassSummary>;

export const ClassDetail = ClassSummary.extend({
  members: z.array(z.object({ id: z.string(), name: z.string(), username: z.string(), joinedAt: int })),
  invites: z.array(z.object({ id: z.string(), username: z.string(), createdAt: int })),
});
export type ClassDetail = z.infer<typeof ClassDetail>;

/** Kết quả gọn của một lượt. Bài mở chỉ có nhãn, không có con số (B7). */
export const ResultSummary = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('scored'), first: int, total: int }).strict(),
  z.object({ kind: z.literal('scale'), average: int.nullable() }).strict(),
  z.object({ kind: z.literal('open'), label: TryLabel.nullable() }).strict(),
  z.object({ kind: z.literal('saved') }).strict(),
]);
export type ResultSummary = z.infer<typeof ResultSummary>;

/** Bộ chọn Unit: Unit đang xem và các Unit của khối có bài đã xuất bản. */
const unitChoice = {
  unit: int.nullable(),
  units: z.array(z.object({ unit: int, name: z.string().nullable() })),
};

export const ProgressCell = z.object({
  /** `started`: đã mở nhưng chưa tới card kết thúc lần nào. */
  status: z.enum(['none', 'started', 'done']),
  /** Số lượt đã làm xong. */
  runs: int,
  /** Kết quả lượt xong gần nhất. */
  result: ResultSummary.nullable(),
});
export type ProgressCell = z.infer<typeof ProgressCell>;

export const ClassProgress = z.object({
  ...unitChoice,
  tasks: z.array(z.object({ code: z.string(), title: z.string(), lesson: int })),
  /** `cells` theo đúng thứ tự của `tasks`. */
  students: z.array(z.object({ id: z.string(), name: z.string(), username: z.string(), cells: z.array(ProgressCell) })),
});
export type ClassProgress = z.infer<typeof ClassProgress>;

/** Câu sai nhiều (Q3 của GĐ4): lấy lượt hoàn thành đầu tiên của từng học sinh. */
export const ClassMistakes = z.object({
  ...unitChoice,
  tasks: z.array(
    z.object({
      code: z.string(),
      title: z.string(),
      items: z.array(z.object({ n: int, text: z.string(), students: int, missed: int })),
    }),
  ),
});
export type ClassMistakes = z.infer<typeof ClassMistakes>;

const attemptHead = {
  id: z.string(),
  code: z.string(),
  title: z.string(),
  status: z.enum(['open', 'finished', 'abandoned']),
  startedAt: int,
  finishedAt: int.nullable(),
  result: ResultSummary.nullable(),
};

export const StudentWork = z.object({
  ...unitChoice,
  /** Khối của lớp, để ghép mã báo cáo. */
  grade: Grade,
  student: z.object({ id: z.string(), name: z.string(), username: z.string() }),
  attempts: z.array(z.object(attemptHead)),
});
export type StudentWork = z.infer<typeof StudentWork>;

export const AttemptWork = z.object({
  ...attemptHead,
  criteria: z.array(FinishCriterion).optional(),
  items: z.array(
    z.object({
      n: int,
      text: z.string(),
      /** Các lần trả lời theo thứ tự; bài nói là chữ học sinh đã xác nhận. */
      answers: z.array(z.string()),
      label: TryLabel.nullable(),
      tries: int,
      hintsUsed: int,
      inputMode: z.string().nullable(),
      /** Điểm phát âm tốt nhất, chỉ bài Nói theo mẫu. */
      score: int.optional(),
      /** Có bản ghi âm nghe được: thời lượng, mili giây. */
      recordingMs: int.optional(),
    }),
  ),
});
export type AttemptWork = z.infer<typeof AttemptWork>;
