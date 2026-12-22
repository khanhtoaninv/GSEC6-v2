// Bảng vận hành: thông báo Zalo, nhật ký AI, nhật ký thao tác.
import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { user } from './accounts';
import { id, int, json, ms } from './common';

export const notification = sqliteTable(
  'notification',
  {
    id: id(),
    studentId: text('student_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    kind: text('kind').notNull(),
    status: text('status', { enum: ['queued', 'sent', 'failed'] }).notNull(),
    payload: json('payload').notNull(),
    createdAt: ms('created_at').notNull(),
    sentAt: ms('sent_at'),
  },
  (t) => [index('notification_status_idx').on(t.status, t.createdAt)],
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
