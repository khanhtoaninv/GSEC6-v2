import { index, primaryKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { bool, id, int, json, ms } from './common';

/** Unit (Spec 3.2a): tự có khi có Task đầu tiên; tên và ghi chú cho AI tùy chọn. */
export const unit = sqliteTable(
  'unit',
  {
    id: id(),
    grade: int('grade').notNull(),
    unitNo: int('unit_no').notNull(),
    name: text('name'),
    aiNotes: text('ai_notes'),
  },
  (t) => [uniqueIndex('unit_uq').on(t.grade, t.unitNo)],
);

export const lessonTitle = sqliteTable(
  'lesson_title',
  {
    grade: int('grade').notNull(),
    unitNo: int('unit_no').notNull(),
    lesson: int('lesson').notNull(),
    title: text('title').notNull(),
  },
  (t) => [primaryKey({ columns: [t.grade, t.unitNo, t.lesson] })],
);

/**
 * Task: `id` cố định; mã 5 số `code` chỉ là thuộc tính, duy nhất kể cả bài lưu trữ (ADR 0005).
 * Bốn cột tách từ `code` luôn cập nhật cùng lúc với `code`.
 */
export const task = sqliteTable(
  'task',
  {
    id: id(),
    code: text('code').notNull(),
    grade: int('grade').notNull(),
    unitNo: int('unit_no').notNull(),
    lesson: int('lesson').notNull(),
    taskNo: int('task_no').notNull(),
    title: text('title').notNull(),
    formId: text('form_id').notNull(),
    optional: bool('optional').notNull().default(false),
    status: text('status', { enum: ['draft', 'published'] }).notNull(),
    archivedAt: ms('archived_at'),
    /** Mã nguồn đã xuất bản bản mới: card nguồn của bài này cần người soạn xem lại (Spec 13.1a). */
    needsReview: bool('needs_review').notNull().default(false),
    createdAt: ms('created_at').notNull(),
    updatedAt: ms('updated_at').notNull(),
  },
  (t) => [
    uniqueIndex('task_code_uq').on(t.code),
    index('task_place_idx').on(t.grade, t.unitNo, t.lesson, t.taskNo),
  ],
);

/** Nội dung JSON theo Task Form; liên kết `saveFor`/`from` trong nội dung lưu `task.id`. */
export const taskVersion = sqliteTable(
  'task_version',
  {
    id: id(),
    taskId: text('task_id')
      .notNull()
      .references(() => task.id, { onDelete: 'cascade' }),
    version: int('version').notNull(),
    content: json('content').notNull(),
    provisional: bool('provisional').notNull(),
    publishedAt: ms('published_at'),
    createdAt: ms('created_at').notNull(),
  },
  (t) => [uniqueIndex('task_version_uq').on(t.taskId, t.version)],
);

/** Chữ và tham số của Task Form (lớp 2), có nháp và xuất bản; lượt làm ghim phiên bản (Spec 13.1c). */
export const taskFormVersion = sqliteTable(
  'task_form_version',
  {
    id: id(),
    formId: text('form_id').notNull(),
    version: int('version').notNull(),
    texts: json('texts').notNull(),
    params: json('params').notNull(),
    status: text('status', { enum: ['draft', 'published'] }).notNull(),
    /** Tăng một mỗi lần ghi bản nháp: người lưu sau trên bản cũ thì bị từ chối (409). */
    rev: int('rev').notNull().default(0),
    publishedAt: ms('published_at'),
    createdAt: ms('created_at').notNull(),
  },
  (t) => [uniqueIndex('task_form_version_uq').on(t.formId, t.version)],
);

/** Cấu hình chung (lớp 1): giới hạn AI, nguồn dịch vụ, mẫu Zalo, câu Coach `chat.*`. */
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: json('value').notNull(),
  updatedAt: ms('updated_at').notNull(),
});

export const audioAsset = sqliteTable(
  'audio_asset',
  {
    id: id(),
    taskVersionId: text('task_version_id')
      .notNull()
      .references(() => taskVersion.id, { onDelete: 'cascade' }),
    r2Key: text('r2_key').notNull(),
    segments: json('segments').notNull(),
    createdAt: ms('created_at').notNull(),
  },
  (t) => [index('audio_asset_version_idx').on(t.taskVersionId)],
);
