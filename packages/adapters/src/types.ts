// Hợp đồng ba dịch vụ ngoài (Kế hoạch v2 12.3 bước 3.3): giám khảo AI, chuyển giọng nói thành chữ, chấm phát âm.
// Mỗi dịch vụ có bản Giả lập và (từ 3B) bản thật cùng giao diện; đổi nhà cung cấp không đụng tới route hay bộ chấm.

/** Mã ẩn danh của lượt làm: thứ duy nhất về người học được gửi ra ngoài (Spec 15). */
export interface Subject {
  anonId: string;
}

export interface AudioInput extends Subject {
  /** WAV 16 kHz mono 16-bit, đã kiểm ở API. */
  wav: Uint8Array;
  durationMs: number;
}

/** Kết quả một lần gọi, kèm phần phải ghi vào `ai_log`. */
export interface Reply<T> {
  value: T;
  model: string;
  promptVersion: string;
  /** Chi phí ước tính, phần triệu đô la; giả lập là 0. */
  costMicros: number;
}

export interface JudgeCriterion {
  id: string;
  text: string;
  /** Kết quả quy tắc từ khóa của người soạn; null khi tiêu chí không có quy tắc. */
  ruleMet: boolean | null;
}
export interface JudgeRequest extends Subject {
  /** Đề bài hoặc khung câu. */
  prompt: string;
  /** Bài làm, đã che tên (`maskNames`). */
  answer: string;
  criteria: JudgeCriterion[];
  /** Số góp ý tối đa: 1, riêng Study with AI là 2 (Spec 8.5). */
  maxTips: 1 | 2;
  /** Ghi chú của người soạn cho AI. */
  instructions?: string | undefined;
}
export interface JudgeResult {
  praise: string | null;
  criteria: { id: string; met: boolean }[];
  tips: string[];
}
export interface AiJudge {
  judge(req: JudgeRequest, signal: AbortSignal): Promise<Reply<JudgeResult>>;
}

export interface SpeechToText {
  /** Chữ nghe được; trống khi không nghe thấy tiếng (bản Giả lập luôn trống). */
  transcribe(req: AudioInput, signal: AbortSignal): Promise<Reply<{ text: string }>>;
}

export interface PronunciationRequest extends AudioInput {
  /** Chữ mẫu để so; null khi nói tự do (Study with AI). */
  reference: string | null;
  /** Dữ liệu chấm giả lập của người soạn; bản thật bỏ qua. */
  sim?: { score?: number | undefined; weak?: string[] | undefined } | undefined;
  /** Số lần đã đọc đơn vị này trước lần này. */
  retry: number;
}
export interface PronunciationResult {
  /** 0–100. */
  score: number;
  /** Từ đọc yếu, để chọn mẹo âm. */
  weak: string[];
}
export interface PronunciationAssessor {
  assess(req: PronunciationRequest, signal: AbortSignal): Promise<Reply<PronunciationResult>>;
}

export interface Adapters {
  ai: AiJudge;
  stt: SpeechToText;
  pronunciation: PronunciationAssessor;
}
export type ServiceName = keyof Adapters;
