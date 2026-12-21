import { integer, text } from 'drizzle-orm/sqlite-core';

/** Id nội bộ: chuỗi ngẫu nhiên, không lộ thứ tự (Kế hoạch v2 mục 5). */
export const id = () => text('id').primaryKey();
/** Thời điểm lưu dạng mili giây kể từ 1970 (UTC). */
export const ms = (name: string) => integer(name, { mode: 'number' });
export const json = (name: string) => text(name, { mode: 'json' });
export const bool = (name: string) => integer(name, { mode: 'boolean' });
export const int = (name: string) => integer(name, { mode: 'number' });
