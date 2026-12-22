// Hợp đồng API màn Giám sát (Spec 13.1 mục 7): nhật ký Zalo, lỗi dịch vụ, ghi âm sắp hết hạn, nhật ký thao tác, báo lỗi.
// Nhật ký AI không trả đầu ra thô vì có thể nhắc lại bài làm của học sinh.
import { z } from 'zod';

export const ProblemDone = z.object({ done: z.boolean() });

export const ZALO_STATUSES = ['queued', 'sent', 'failed', 'cancelled'] as const;
export type ZaloStatus = (typeof ZALO_STATUSES)[number];

/** Một trang, mới nhất trước. `next`: gửi lại ở `before` để lấy trang sau; null là hết. */
export interface MonitorPage<T> {
  rows: T[];
  next: string | null;
}

export interface MonitorSummary {
  /** Báo lỗi chưa xử lý. */
  problems: number;
  zalo: Record<ZaloStatus, number>;
  zaloSource: string;
  /** Tin đã quá giờ gửi hơn 2 giờ: việc chạy theo giờ có thể đang dừng. */
  zaloLate: number;
  /** Số lần gọi từng dịch vụ trong 24 giờ qua. */
  services: { service: string; calls: number; failed: number }[];
  recordings: { total: number; /** Hết hạn trong 30 ngày tới. */ soon: number; /** Quá hạn mà chưa xóa. */ overdue: number };
}

export interface ProblemRow {
  id: string;
  username: string;
  text: string;
  code: string | null;
  version: string;
  createdAt: number;
  doneAt: number | null;
}
export interface ZaloRow {
  id: string;
  username: string;
  /** Lesson của tin, dạng mã báo cáo. */
  lesson: string | null;
  status: ZaloStatus;
  attempts: number;
  nextAt: number;
  error: string | null;
  source: string | null;
  createdAt: number;
  sentAt: number | null;
}
export interface AiRow {
  id: string;
  service: string;
  status: string;
  model: string | null;
  latencyMs: number | null;
  createdAt: number;
}
export interface DueRecordings {
  total: number;
  /** Tối đa 100 bản hết hạn sớm nhất. */
  rows: { id: string; username: string; code: string; item: number; createdAt: number; expiresAt: number }[];
}
export interface AuditRow {
  id: string;
  action: string;
  /** Tên đăng nhập người làm; null là việc tự chạy hoặc tài khoản không còn. */
  actor: string | null;
  /** Tên đăng nhập khi thao tác lên một tài khoản. */
  target: string | null;
  detail: Record<string, unknown> | null;
  createdAt: number;
}
