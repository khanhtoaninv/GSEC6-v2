import { index, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { user } from './accounts';
import { task, taskFormVersion, taskVersion } from './content';
import { id, int, json, ms } from './common';

/** Một lượt làm: ghim phiên bản bài và phiên bản Task Form (Spec 14.3). */
export const attempt = sqliteTable(
  'attempt',
  {
    id: id(),
    studentId: text('student_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    taskVersionId: text('task_version_id')
      .notNull()
      .references(() => taskVersion.id),
    formVersionId: text('form_version_id')
      .notNull()
      .references(() => taskFormVersion.id),
    status: text('status', { enum: ['open', 'finished', 'abandoned'] }).notNull(),
    /** Trạng thái chấm đang làm (bậc thang, lựa chọn đã khóa); chỉ máy chủ đọc. */
    state: json('state'),
    result: json('result'),
    /** Tăng một mỗi lần ghi: hai yêu cầu cùng lúc thì chỉ một yêu cầu ghi được (409). */
    rev: int('rev').notNull().default(0),
    startedAt: ms('started_at').notNull(),
    finishedAt: ms('finished_at'),
  },
  (t) => [index('attempt_student_idx').on(t.studentId, t.startedAt)],
);

/** Một đơn vị trong lượt: các lần trả lời, số lượt, nhãn, gợi ý đã dùng, chế độ nhập (lưu thô). */
export const attemptUnit = sqliteTable(
  'attempt_unit',
  {
    id: id(),
    attemptId: text('attempt_id')
      .notNull()
      .references(() => attempt.id, { onDelete: 'cascade' }),
    unitIndex: int('unit_index').notNull(),
    answers: json('answers').notNull(),
    tries: int('tries').notNull(),
    label: text('label'),
    hintsUsed: int('hints_used').notNull().default(0),
    inputMode: text('input_mode'),
  },
  (t) => [uniqueIndex('attempt_unit_uq').on(t.attemptId, t.unitIndex)],
);

/**
 * Bản ghi âm trên R2, hết hạn sau 1 năm (T5). Trỏ lượt làm và số đơn vị vì `attempt_unit` chỉ có khi lượt đã xong;
 * mỗi câu của một lượt chỉ giữ bản cuối (Q4 của GĐ4).
 */
export const recording = sqliteTable(
  'recording',
  {
    id: id(),
    attemptId: text('attempt_id')
      .notNull()
      .references(() => attempt.id, { onDelete: 'cascade' }),
    unitIndex: int('unit_index').notNull(),
    r2Key: text('r2_key').notNull(),
    durationMs: int('duration_ms').notNull(),
    createdAt: ms('created_at').notNull(),
    expiresAt: ms('expires_at').notNull(),
  },
  (t) => [uniqueIndex('recording_uq').on(t.attemptId, t.unitIndex), index('recording_expires_idx').on(t.expiresAt)],
);

export const transcript = sqliteTable('transcript', {
  id: id(),
  attemptUnitId: text('attempt_unit_id')
    .notNull()
    .references(() => attemptUnit.id, { onDelete: 'cascade' }),
  text: text('text').notNull(),
  confirmedAt: ms('confirmed_at').notNull(),
});

/** Nội dung học sinh lưu ở mã nguồn cho mã nhận (Spec 3.3); trỏ `task.id` (ADR 0005). */
export const storedContent = sqliteTable(
  'stored_content',
  {
    id: id(),
    studentId: text('student_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    sourceTaskId: text('source_task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    content: json('content').notNull(),
    updatedAt: ms('updated_at').notNull(),
  },
  (t) => [uniqueIndex('stored_content_uq').on(t.studentId, t.sourceTaskId)],
);

export const report = sqliteTable(
  'report',
  {
    id: id(),
    studentId: text('student_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['lesson', 'unit'] }).notNull(),
    grade: int('grade').notNull(),
    unitNo: int('unit_no').notNull(),
    lesson: int('lesson'),
    data: json('data').notNull(),
    createdAt: ms('created_at').notNull(),
  },
  (t) => [index('report_student_idx').on(t.studentId, t.createdAt)],
);
