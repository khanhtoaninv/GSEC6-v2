// Kiểu kết nối D1 dùng chung cho tầng domain.
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type * as schema from '../db/schema';

export type Db = DrizzleD1Database<typeof schema>;

/** Câu ghi bị chặn vì cột NOT NULL này nhận NULL: cách làm hỏng cả batch khi dữ liệu đã đổi từ lúc đọc. */
export function failsGuard(e: unknown, column: string): boolean {
  return failsWith(e, `NOT NULL constraint failed: ${column}`);
}

/** Câu chèn bị chặn vì đã có dòng trùng ở cột này: người khác vừa ghi trước. */
export const isDuplicate = (e: unknown, column: string): boolean => failsWith(e, `UNIQUE constraint failed: ${column}`);

function failsWith(e: unknown, text: string): boolean {
  for (let x = e; x instanceof Error; x = x.cause) if (x.message.includes(text)) return true;
  return false;
}
