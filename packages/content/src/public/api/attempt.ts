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
});
export type RepairStep = z.infer<typeof RepairStep>;

export const TryLabel = z.enum(['first', 'second', 'third', 'fourthPlus', 'kept', 'practise']);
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

export const Finish = z.object({
  kind: z.enum(['scored', 'saved']),
  items: z.array(FinishItem),
  groups: z.array(FinishGroup).optional(),
  firstCount: z.number().int(),
  total: z.number().int(),
  /** Script bài nghe theo đoạn (Spec 5.4: chỉ lộ ở cuối bài). */
  script: z.array(z.object({ label: z.string(), start: z.number(), end: z.number(), text: z.string() })).optional(),
  /** Lựa chọn đã lưu của bài không chấm. */
  choice: z.string().optional(),
  next: NextCode.nullable(),
  unitDone: z.boolean(),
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
export const UnitStep = RepairStep.pick({ item: true, n: true, tryNo: true, hint: true, vi: true });
export type UnitStep = z.infer<typeof UnitStep>;

/** Chấm một đơn vị: đạt thì có nhãn lượt; chưa đạt thì có bước sửa; đơn vị cuối đạt thì có card kết thúc. */
export const UnitResponse = z.object({
  ok: z.boolean(),
  item: z.number().int(),
  label: TryLabel.nullable(),
  step: UnitStep.nullable(),
  finish: Finish.nullable(),
});
export type UnitResponse = z.infer<typeof UnitResponse>;

const line = z.string().max(200);
/** Câu trả lời một câu: một chữ, hoặc một chữ cho mỗi chỗ trống. */
export const Answer = z.union([line, z.array(line).max(4)]);
export type Answer = z.infer<typeof Answer>;

/** Yêu cầu từ App. */
export const FirstRequest = z.object({ answers: z.array(Answer).max(60) });
const itemIndex = z.number().int().min(0).max(59);
export const RepairRequest = z.object({ item: itemIndex, answer: Answer });
export const UnitRequest = z.object({ item: itemIndex, answer: z.string().max(300), mode: InputMode });
export const SaveRequest = z.object({ choice: z.string().max(200), other: z.string().max(200).optional() });
