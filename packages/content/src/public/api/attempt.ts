// Hợp đồng API của lượt làm (khuôn Cả bài, Từng đơn vị, không chấm): lược đồ dùng chung cho API và App.
import { z } from 'zod';
import { InputMode } from '../../common/public';

/**
 * API lọc mọi phản hồi qua các lược đồ này trước khi gửi (danh sách cho phép, Kế hoạch v2 R2 của 12.1):
 * trước card kết thúc không có trường nào mang đáp án.
 */
export const ItemResult = z.object({
  n: z.number().int(),
  answer: z.string().nullable(),
  ok: z.boolean(),
});
export type ItemResult = z.infer<typeof ItemResult>;

/** Một bước sửa (bậc thang, Spec 7.2): câu đang sửa, gợi ý của bậc hiện tại, lựa chọn đã khóa. */
export const RepairStep = z.object({
  item: z.number().int(),
  n: z.number().int(),
  /** Lần thử thứ mấy của câu này (2 = lần sửa đầu tiên). */
  tryNo: z.number().int(),
  /** Thứ tự câu đang sửa trong số câu cần sửa ("Item 2 · 1 of 5"). */
  order: z.number().int(),
  count: z.number().int(),
  hint: z.string(),
  /** Gợi ý tiếng Việt, chỉ có từ lượt `viFromTry`. */
  vi: z.string().nullable(),
  locked: z.array(z.string()),
  /** Bài AI xét: còn được sửa và chấm lại không; hết lượt thì chỉ còn Keep. */
  canRetry: z.boolean().optional(),
});
export type RepairStep = z.infer<typeof RepairStep>;

/**
 * Nhãn một đơn vị (Spec 7.1): lượt làm (bài có khóa), `ready`/`improved`/`kept` (Rubric AI), `practise` (Move on),
 * `notChecked` khi dịch vụ chấm không dùng được (Q4 của GĐ3), không tính là sai.
 */
export const TryLabel = z.enum(['first', 'second', 'third', 'fourthPlus', 'ready', 'improved', 'kept', 'practise', 'notChecked']);
export type TryLabel = z.infer<typeof TryLabel>;

export const FinishItem = z.object({
  n: z.number().int(),
  answer: z.string().nullable(),
  tries: z.number().int(),
  label: TryLabel,
  /** Đáp án hoàn chỉnh (chỉ có ở card kết thúc). */
  key: z.string().optional(),
  fullLine: z.string().optional(),
  /** Lời giải thích của người soạn (Q4 của GĐ2: chỉ ở See details). */
  why: z.string().optional(),
  /** Điểm phát âm (chỉ bài Nói theo mẫu). */
  score: z.number().int().min(0).max(100).optional(),
  /** Câu mẫu của người soạn khi học sinh Move on (nhãn Example). */
  example: z.string().optional(),
  /** Câu hỏi hoặc tên dòng của đơn vị (hỏi–đáp, biểu mẫu). */
  prompt: z.string().optional(),
  /** Câu Coach trả lời (60146). */
  reply: z.string().optional(),
});

/** Một dãy của bài sắp xếp theo nhãn ở See details: thứ tự đúng, câu theo thứ tự, nhãn lượt của cả dãy. */
export const FinishGroup = z.object({
  name: z.string().optional(),
  order: z.array(z.string()),
  lines: z.array(z.string()),
  tries: z.number().int(),
  label: TryLabel,
});

export const NextCode = z.object({ code: z.string(), title: z.string() });

/** Tiêu chí của bài chấm Rubric AI ở card kết thúc: chỉ có nhãn, không có số (B7). */
export const FinishCriterion = z.object({
  text: z.string(),
  label: TryLabel.extract(['ready', 'improved', 'kept', 'notChecked']),
});

const FinishShape = z.object({
  /** `scored` có khóa · `saved` không chấm · `scale` thang điểm · `open` sản phẩm mở, chỉ hiện nhãn. */
  kind: z.enum(['scored', 'saved', 'scale', 'open']),
  items: z.array(FinishItem),
  groups: z.array(FinishGroup).optional(),
  firstCount: z.number().int(),
  total: z.number().int(),
  /** Script bài nghe theo đoạn (Spec 5.4: chỉ lộ ở cuối bài). */
  script: z.array(z.object({ label: z.string(), start: z.number(), end: z.number(), text: z.string() })).optional(),
  /** Lựa chọn đã lưu của bài không chấm. */
  choice: z.string().optional(),
  /** Điểm trung bình của bài thang điểm. */
  average: z.number().int().min(0).max(100).optional(),
  criteria: z.array(FinishCriterion).optional(),
  /** Sản phẩm vừa lưu: số câu và mã sẽ dùng lại ("4 sentences saved for 60116"). */
  saved: z.object({ count: z.number().int(), code: z.string().nullable() }).optional(),
  /** Kết quả lấy từ dịch vụ giả lập. */
  simulated: z.boolean().optional(),
  /** Lượt này vừa làm xong Lesson lần đầu (Spec 10.2): số Lesson và mã báo cáo. */
  lessonDone: z.object({ lesson: z.number().int(), report: z.string() }).optional(),
  next: NextCode.nullable(),
  unitDone: z.boolean(),
});
/** Chỉ bài thang điểm được mang điểm: bài mở không bao giờ gửi con số điểm xuống máy (B7). */
export const Finish = FinishShape.refine((f) => f.kind === 'scale' || (f.average === undefined && f.items.every((i) => i.score === undefined)), {
  message: 'Chỉ bài thang điểm có điểm.',
});
export type Finish = z.infer<typeof Finish>;

export const FirstResponse = z.object({
  results: z.array(ItemResult),
  step: RepairStep.nullable(),
  finish: Finish.nullable(),
});
export type FirstResponse = z.infer<typeof FirstResponse>;

export const RepairResponse = z.object({
  ok: z.boolean(),
  item: z.number().int(),
  step: RepairStep.nullable(),
  finish: Finish.nullable(),
});
export type RepairResponse = z.infer<typeof RepairResponse>;

/** Bước sửa trong card của khuôn Từng đơn vị (Spec 6.2). */
export const UnitStep = RepairStep.pick({ item: true, n: true, tryNo: true, hint: true, vi: true, canRetry: true }).extend({
  /** Đã tới lúc hiện lối ra (Move on, Keep my…); máy chủ kiểm lại khi học sinh bấm. */
  exit: z.boolean().optional(),
  /** Gợi ý này là góp ý của AI (nhãn nhỏ "AI"). */
  ai: z.boolean().optional(),
});
export type UnitStep = z.infer<typeof UnitStep>;

const unitResult = {
  ok: z.boolean(),
  item: z.number().int(),
  label: TryLabel.nullable(),
  step: UnitStep.nullable(),
  finish: Finish.nullable(),
};
/** Chấm một đơn vị: đạt thì có nhãn lượt; chưa đạt thì có bước sửa; đơn vị cuối đạt thì có card kết thúc. */
export const UnitResponse = z.object({
  ...unitResult,
  /** Lý do chưa đạt mà App cần nói khác "Not yet.": câu quá ngắn. */
  note: z.literal('short').optional(),
  /** Câu Coach trả lời, chỉ gửi sau khi câu hỏi đạt (60146). */
  reply: z.string().optional(),
  /** Bài AI xét: từng tiêu chí có hay thiếu, theo thứ tự tiêu chí công khai (60165). */
  met: z.array(z.boolean()).optional(),
  /** Lời khen của AI; trống thì App dùng câu mặc định. */
  praise: z.string().nullable().optional(),
});
export type UnitResponse = z.infer<typeof UnitResponse>;

/** Chấm phát âm một đơn vị của bài Nói theo mẫu. */
export const ReadResponse = z.object({ ...unitResult, score: z.number().int().min(0).max(100), simulated: z.boolean() });
export type ReadResponse = z.infer<typeof ReadResponse>;

/** Move on hoặc Keep một đơn vị: nhãn, câu mẫu (khóa mềm) và card kết thúc khi đó là đơn vị cuối. */
export const KeepResponse = z.object({
  item: z.number().int(),
  label: TryLabel,
  example: z.string().optional(),
  reply: z.string().optional(),
  /** Điểm tốt nhất đã có của đơn vị (Nói theo mẫu). */
  score: z.number().int().min(0).max(100).optional(),
  /** Bản được giữ; bài nói là lần nói tốt nhất. */
  answer: z.string().optional(),
  /** Biểu mẫu: dòng cần sửa kế tiếp. */
  step: RepairStep.nullable().optional(),
  finish: Finish.nullable(),
});
export type KeepResponse = z.infer<typeof KeepResponse>;

/** Chữ nghe được từ bản ghi; `simulated` thì chữ trống và học sinh tự gõ câu vừa nói. */
export const TranscribeResponse = z.object({ text: z.string(), simulated: z.boolean() });
export type TranscribeResponse = z.infer<typeof TranscribeResponse>;

/** Đơn vị đã qua, để hiện lại khi mở tiếp bài làm dở. */
export const ResumeUnit = z.object({
  answer: z.string(),
  label: TryLabel,
  score: z.number().int().min(0).max(100).optional(),
  /** Câu mẫu, chỉ khi học sinh đã Move on. */
  example: z.string().optional(),
  reply: z.string().optional(),
});
/** Lần chưa đạt gần nhất của đơn vị đang làm. */
export const ResumeLast = z.object({ answer: z.string(), praise: z.string().nullable().optional(), met: z.array(z.boolean()).optional() });

/** Phần đã nộp của lượt làm dở (Spec 4.5): đủ để App dựng lại màn đang làm, không có đáp án. */
export const Resume = z.discriminatedUnion('flow', [
  z.object({
    flow: z.literal('batch'),
    results: z.array(ItemResult),
    /** Chữ của câu đã sửa đúng; câu khác thì null. */
    fixed: z.array(z.string().nullable()),
    /** Câu trả lời mới nhất ở chỗ đang sửa. */
    last: z.string().nullable(),
    step: RepairStep,
  }),
  z.object({ flow: z.literal('sequence'), done: z.array(ResumeUnit), step: UnitStep.nullable(), last: ResumeLast.nullable() }),
]);
export type Resume = z.infer<typeof Resume>;

const line = z.string().max(200);
/** Câu trả lời một câu: một chữ, hoặc một chữ cho mỗi chỗ trống. */
export const Answer = z.union([line, z.array(line).max(4)]);
export type Answer = z.infer<typeof Answer>;

/** Yêu cầu từ App. */
/** `unchecked` (biểu mẫu): AI không dùng được, học sinh nộp mà không chờ AI xét. */
export const FirstRequest = z.object({ answers: z.array(Answer).max(60), unchecked: z.boolean().default(false) });
/** Thời lượng một bản ghi: App tự dừng ở mức tối đa, API từ chối ngoài khoảng này. Đọc theo mẫu tối đa 30 giây (F2 của GĐ3). */
export const RECORDING = { minMs: 300, maxMs: 60_000, readMaxMs: 30_000 } as const;
const itemIndex = z.number().int().min(0).max(59);
export const RepairRequest = z.object({ item: itemIndex, answer: Answer });
/** `?item=` trên đường dẫn: chỉ nhận chữ số, để trống không bị hiểu là 0. */
export const ItemQuery = z.string().regex(/^\d{1,2}$/).transform(Number).pipe(itemIndex);
/** Độ dài tối đa một câu trả lời, theo ký tự: một câu, hoặc đoạn văn và bài nói. Máy chủ giữ mức của từng dạng. */
export const TEXT_MAX = { line: 300, long: 1200, note: 200 } as const;
const longText = z.string().max(TEXT_MAX.long);
export const UnitRequest = z.object({ item: itemIndex, answer: longText, mode: InputMode });
/** `unchecked`: App không chấm được (dịch vụ lỗi, không có micro) nên xin bỏ qua ngay (Q4 của GĐ3). */
export const KeepRequest = z.object({
  item: itemIndex,
  unchecked: z.boolean().default(false),
  /** Bài AI xét, khi `unchecked`: bài học sinh vừa gửi mà chưa chấm được. */
  answer: longText.optional(),
  mode: InputMode.optional(),
});
export const SaveRequest = z.object({ choice: z.string().max(200), other: z.string().max(200).optional() });
