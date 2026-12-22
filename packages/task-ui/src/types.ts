// Hợp đồng giữa App và module dạng bài (Kế hoạch v2 bước 1.6): mount(task, ctx) → onDone(kết thúc).
// task-ui không gọi mạng (luật 6): mọi lần gửi đi qua ctx.api do App cung cấp.
import type { Answer, Finish, FirstResponse, KeepResponse, PublicTask, ReadResponse, RepairResponse, Resume, Source, TranscribeResponse, UnitResponse } from '@gsec/content';
import type { Clock, EntryMode, Recorder, Voice } from '@gsec/ui';

export interface Work {
  answer: string;
  mode: EntryMode;
}

export interface TaskApi {
  /** `unchecked` (biểu mẫu): nộp mà không chờ AI, khi AI không dùng được. */
  first(answers: Answer[], unchecked?: boolean): Promise<FirstResponse>;
  repair(item: number, answer: Answer): Promise<RepairResponse>;
  /** Chấm một đơn vị của khuôn Từng đơn vị. */
  unit(item: number, answer: string, mode: EntryMode): Promise<UnitResponse>;
  /** Chuyển bản ghi của đơn vị đang làm thành chữ; lỗi mang `code` của API (`rate_limited`, `service_down`…). */
  transcribe(item: number, wav: Blob): Promise<TranscribeResponse>;
  /** Chấm phát âm đơn vị đang làm của bài Nói theo mẫu; lỗi mang `code` như `transcribe`. */
  read(item: number, wav: Blob): Promise<ReadResponse>;
  /** Bỏ qua hoặc giữ đơn vị đang làm; `unchecked` khi App không chấm được, bài AI xét gửi kèm bài làm (`work`). */
  keep(item: number, unchecked: boolean, work?: Work): Promise<KeepResponse>;
  save(choice: string, other?: string): Promise<Finish>;
}

export interface TaskCtx {
  /** Chữ Task Form đã ghép 3 lớp (API gửi kèm bài). */
  texts: Record<string, string>;
  /** Tham số Task Form đã ghép 3 lớp. */
  params: Record<string, unknown>;
  api: TaskApi;
  /** Mở tiếp bài làm dở: phần học sinh đã nộp. Chỉ đọc lúc dựng module. */
  resume?: Resume | undefined;
  /** Card nguồn của Study with AI: bài đã lưu hoặc ghi chú mẫu. */
  source?: Source | undefined;
  /** AI chấm bài đang là bản giả lập. */
  aiSimulated?: boolean | undefined;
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
  /** Tải tệp audio của bài; không có thì bài nghe phát giả lập. */
  loadAudio?: ((file: string) => Promise<Blob>) | undefined;
  /** Tốc độ audio (e2e đặt nhanh hơn). */
  audioRate?: number;
}

export interface TaskProps<T extends PublicTask = PublicTask> {
  task: T;
  ctx: TaskCtx;
}
