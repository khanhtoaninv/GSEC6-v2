// Hợp đồng giữa App và module dạng bài (Kế hoạch v2 bước 1.6): mount(task, ctx) → onDone(kết thúc).
// task-ui không gọi mạng (luật 6): mọi lần gửi đi qua ctx.api do App cung cấp.
import type { Answer, Finish, FirstResponse, KeepResponse, PublicTask, ReadResponse, RepairResponse, TranscribeResponse, UnitResponse } from '@gsec/content';
import type { Clock, EntryMode, Recorder, Voice } from '@gsec/ui';

export interface TaskApi {
  first(answers: Answer[]): Promise<FirstResponse>;
  repair(item: number, answer: Answer): Promise<RepairResponse>;
  /** Chấm một đơn vị của khuôn Từng đơn vị. */
  unit(item: number, answer: string, mode: EntryMode): Promise<UnitResponse>;
  /** Chuyển bản ghi của đơn vị đang làm thành chữ; lỗi mang `code` của API (`rate_limited`, `service_down`…). */
  transcribe(item: number, wav: Blob): Promise<TranscribeResponse>;
  /** Chấm phát âm đơn vị đang làm của bài Nói theo mẫu; lỗi mang `code` như `transcribe`. */
  read(item: number, wav: Blob): Promise<ReadResponse>;
  /** Bỏ qua đơn vị đang làm; `unchecked` khi App không chấm được. */
  keep(item: number, unchecked: boolean): Promise<KeepResponse>;
  save(choice: string, other?: string): Promise<Finish>;
}

export interface TaskCtx {
  /** Chữ Task Form đã ghép 3 lớp (API gửi kèm bài). */
  texts: Record<string, string>;
  /** Tham số Task Form đã ghép 3 lớp. */
  params: Record<string, unknown>;
  api: TaskApi;
  /** Tới card kết thúc. */
  onDone(finish: Finish): void;
  /** Bấm Reset ở card kết thúc: App mở lượt mới cho cùng mã. */
  onReset(): void;
  /** Học sinh vừa thao tác (App kéo neo cuộn về đáy). */
  onActivity?(): void;
  /** Bộ ghi âm cho cách nhập Speak; không có thì bài chỉ còn Type. */
  recorder?: Recorder;
  /** Giọng đọc của máy cho câu hỏi của Coach; không có thì ẩn nút nghe. */
  voice?: Voice;
  /** Lựa chọn nhỏ nhớ trên máy (cách nhập theo dạng bài). */
  prefs?: { get(key: string): string | null; set(key: string, value: string): void };
  /** Đồng hồ cho audio giả lập (test thay được). */
  clock?: Clock;
  /** Tốc độ audio giả lập (e2e đặt nhanh hơn). */
  audioRate?: number;
}

export interface TaskProps<T extends PublicTask = PublicTask> {
  task: T;
  ctx: TaskCtx;
}
