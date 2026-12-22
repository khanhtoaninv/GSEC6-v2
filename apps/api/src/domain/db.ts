// Kiểu kết nối D1 dùng chung cho tầng domain.
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type * as schema from '../db/schema';

export type Db = DrizzleD1Database<typeof schema>;

/** Câu ghi bị chặn vì cột NOT NULL này nhận NULL: cách làm hỏng cả batch khi dữ liệu đã đổi từ lúc đọc. */
export function failsGuard(e: unknown, column: string): boolean {
  for (let x = e; x instanceof Error; x = x.cause) if (x.message.includes(`NOT NULL constraint failed: ${column}`)) return true;
  return false;
}
