// Khen thưởng mức nhẹ (Spec 12): mốc số mã đã làm xong và chuỗi ngày học. Không điểm, không so sánh với bạn.
import { ReportApi } from '@gsec/content';

const DAY = 24 * 3_600_000;
const VN_OFFSET = 7 * 3_600_000;

/** Số thứ tự của ngày ở Việt Nam (đổi ngày lúc 0 giờ, UTC+7). */
export const dayOf = (ms: number) => Math.floor((ms + VN_OFFSET) / DAY);

/** Số ngày liên tiếp tính ngược từ hôm nay; hôm nay chưa học thì tính từ hôm qua. `days`: các ngày có học, mới nhất trước. */
export function streakOf(days: readonly number[], today: number): number {
  const last = days[0];
  if (last === undefined || last < today - 1) return 0;
  let n = 1;
  while (days[n] === last - n) n++;
  return n;
}

export const milestonesOf = (finishedTasks: number): number[] => ReportApi.MILESTONES.filter((m) => finishedTasks >= m);
