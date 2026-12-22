// Chữ và chip của báo cáo Lesson, Unit (Spec 10.3): bản học sinh khích lệ, không so sánh.
import { defaultText, fillText, resolveChatTexts, type Report } from '@gsec/content';
import type { ChipSpec } from '../chat/model';

const T = resolveChatTexts();
export const t = (key: string, vars: Record<string, string | number> = {}) => fillText(T[key] ?? key, vars);
/** Chữ của card kết thúc, để kết quả ở báo cáo nói giống See details. */
const form = (key: string, vars: Record<string, string | number> = {}) => fillText(defaultText(key) ?? key, vars);

export function reportTitle(r: Pick<Report, 'unit' | 'lesson'>): string {
  return r.lesson === null ? t('chat.reportUnit', { unit: r.unit }) : t('chat.reportLesson', { lesson: r.lesson });
}

/** Kết quả một mã. Bài mở chỉ có nhãn, không có con số (B7). */
export function taskResult(task: Report['tasks'][number]): string {
  if (task.runs === 0) return t('chat.reportNotDone');
  const r = task.result;
  if (!r || r.kind === 'saved') return form('finish.saved');
  if (r.kind === 'open') return r.label ? form(`tag.${r.label}`) : form('finish.saved');
  if (r.kind === 'scale') return r.average === null ? form('tag.notChecked') : form('finish.score', { score: r.average });
  return form('finish.firstOf', { first: r.first, total: r.total });
}

/** Lời Coach ở đầu báo cáo theo tiến độ, tiếng Anh và tiếng Việt. */
export function cheer(r: Report): { text: string; vi: string } {
  const key = r.complete ? 'chat.reportComplete' : r.done > 0 ? 'chat.reportGoing' : 'chat.reportNone';
  return { text: t(key), vi: t(`${key}Vi`) };
}

/** Huy hiệu đã có: Lesson đã xong trong phạm vi báo cáo, rồi các mốc số mã. */
export function badges(r: Report): string[] {
  const lessons = r.lessons.filter((l) => l.complete && (r.lesson === null || l.lesson === r.lesson));
  return [...lessons.map((l) => t('chat.badgeLesson', { lesson: l.lesson })), ...r.milestones.map((n) => (n === 1 ? t('chat.badgeFirst') : t('chat.badgeTasks', { n })))];
}

/** Hàng chip dưới báo cáo: làm lại mã cần ôn, hoặc nhập mã khác. */
export function reportChips(r: Report): ChipSpec[] {
  return [
    ...r.review.map(({ code }): ChipSpec => ({ id: code, label: t('chat.reportAgain', { code }), action: { kind: 'open', code } })),
    { id: 'keypad', label: t('chat.enterCode'), icon: 'keyboard', action: { kind: 'keypad' } },
  ];
}
