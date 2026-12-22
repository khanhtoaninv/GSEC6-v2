// Bảng vận hành: thông báo Zalo, nhật ký AI, nhật ký thao tác.
import { index, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { user } from './accounts';
import { id, int, json, ms } from './common';

/**
 * Tin gửi phụ huynh (Spec 10.5) và cũng là hàng đợi (Q7 của GĐ4): việc chạy theo giờ đọc các dòng `queued` đã tới giờ.
 * `payload` không có tên học sinh hay số điện thoại; hai thứ đó tra trong hồ sơ lúc gửi.
 */
export const notification = sqliteTable(
  'notification',
  {
    id: id(),
    studentId: text('student_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    status: text('status', { enum: ['queued', 'sent', 'failed', 'cancelled'] }).notNull(),
    /** Chống gửi trùng: mỗi học sinh mỗi Lesson một khóa. */
    dedupeKey: text('dedupe_key'),
    payload: json('payload').notNull(),
    attempts: int('attempts').notNull().default(0),
    /** Chưa tới giờ này thì chưa gửi (lùi dần sau mỗi lần lỗi). */
    nextAt: ms('next_at').notNull().default(0),
    /** Loại lỗi của lần gửi gần nhất, hoặc lý do hủy. */
    error: text('error'),
    /** Nguồn đã gửi: `simulated` là chỉ ghi nhật ký, không có tin nào tới phụ huynh. */
    source: text('source'),
    createdAt: ms('created_at').notNull(),
    sentAt: ms('sent_at'),
  },
  (t) => [index('notification_status_idx').on(t.status, t.nextAt), uniqueIndex('notification_dedupe_uq').on(t.dedupeKey)],
);

/** Nhật ký dịch vụ AI, chuyển giọng nói, chấm phát âm: chỉ mã ẩn danh, không tên học sinh (Spec 15). */
export const aiLog = sqliteTable(
  'ai_log',
  {
    id: id(),
    role: text('role').notNull(),
    anonId: text('anon_id').notNull(),
    promptVersion: text('prompt_version').notNull(),
    /** `ok` hoặc loại lỗi (down, timeout, invalid, refused). */
    status: text('status').notNull().default('ok'),
    model: text('model'),
    output: json('output'),
    latencyMs: int('latency_ms'),
    costMicros: int('cost_micros'),
    createdAt: ms('created_at').notNull(),
  },
  (t) => [index('ai_log_created_idx').on(t.createdAt)],
);

/** Nhật ký thao tác Admin và mọi lần nghe ghi âm (Kế hoạch v2 mục 8.1). */
export const auditLog = sqliteTable(
  'audit_log',
  {
    id: id(),
    actorId: text('actor_id'),
    action: text('action').notNull(),
    targetType: text('target_type').notNull(),
    targetId: text('target_id').notNull(),
    detail: json('detail'),
    createdAt: ms('created_at').notNull(),
  },
  (t) => [index('audit_target_idx').on(t.targetType, t.targetId), index('audit_created_idx').on(t.createdAt)],
);
