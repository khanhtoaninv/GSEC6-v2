// Nhóm kỹ năng ở báo cáo (Spec 10.3): theo dạng gốc của Task Form.
import type { BaseType } from './formDef';

export const SKILLS = ['choose', 'order', 'short', 'repeat', 'open'] as const satisfies readonly BaseType[];

/** Tên nhóm: tiếng Anh cho học sinh, tiếng Việt cho giáo viên và phụ huynh. */
export const SKILL_NAMES: Record<BaseType, { en: string; vi: string }> = {
  choose: { en: 'Choosing the right answer', vi: 'Chọn đáp án đúng' },
  order: { en: 'Putting things in order', vi: 'Sắp xếp theo thứ tự' },
  short: { en: 'Giving short answers', vi: 'Trả lời ngắn' },
  repeat: { en: 'Speaking clearly', vi: 'Đọc theo mẫu' },
  open: { en: 'Writing and talking', vi: 'Viết và nói theo ý mình' },
};
