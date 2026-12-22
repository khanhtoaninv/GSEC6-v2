// Vị trí của bài sắp xếp theo nhãn (Spec 8.2), trải phẳng qua mọi dãy: App và bộ chấm dùng chung một cách đếm.
export interface Place {
  /** Thứ tự dãy (0, 1, …). */
  group: number;
  /** Số vị trí trong dãy, đếm từ 1 và tính cả câu cố định. */
  place: number;
}

/** Các vị trí học sinh phải điền; câu đầu cố định không tính. */
export function placesOf(groups: readonly { labels: readonly string[]; fixedFirst?: boolean | undefined }[]): Place[] {
  return groups.flatMap((g, group) => g.labels.map((_, i) => ({ group, place: i + 1 })).slice(g.fixedFirst ? 1 : 0));
}
