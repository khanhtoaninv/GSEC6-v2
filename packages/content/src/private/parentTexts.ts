// Chữ điền vào các ô của mẫu tin Zalo gửi phụ huynh (Spec 10.5, 13.1c lớp 1). Khung tin do Zalo duyệt; tên học sinh do App điền
// lúc gửi. Tin không có điểm (B7) vì không biến nào ở đây mang điểm.
import type { TextEntry } from '../public/texts/types';

export const PARENT_TEXTS = {
  'parent.lesson': ['Lesson {lesson} (Unit {unit}, Tiếng Anh {grade}){title}', 'Ô Lesson. {title} là dấu hai chấm và tên Lesson, trống khi Lesson chưa có tên.'],
  'parent.progress': ['Đã xong {done}/{total} Lesson của Unit {unit}', 'Ô Tiến độ ({done} trên {total} Lesson đã xong).'],
  'parent.good': ['Làm tốt: {skills}', 'Ô Điểm nổi bật khi có phần làm tốt ({skills}).'],
  'parent.none': ['Đã làm hết các bài của Lesson', 'Ô Điểm nổi bật khi chưa có phần nào nổi trội.'],
} as const satisfies Record<string, TextEntry>;
export type ParentTextKey = keyof typeof PARENT_TEXTS;

/** Mỗi ô của mẫu tin Zalo chỉ chứa được chữ ngắn. */
export const PARENT_TEXT_MAX = 100;

export const resolveParentTexts = (edited: Record<string, string> = {}): Record<ParentTextKey, string> =>
  Object.fromEntries(Object.entries(PARENT_TEXTS).map(([key, [text]]) => [key, edited[key] ?? text])) as Record<ParentTextKey, string>;
