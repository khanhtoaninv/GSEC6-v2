import { z } from 'zod';
import { InputMode } from '../common/public';
import type { TextGroup } from './texts/catalog';

/** 14 Task Form (Spec 8, 13.1b). Id cố định: gắn với mã chấm và module giao diện. */
export const FORM_IDS = [
  'choose.matrix',
  'choose.bank',
  'choose.noKey',
  'order.label',
  'order.pieces',
  'short.blanks',
  'short.sentence',
  'repeat',
  'open.write',
  'open.talk',
  'open.form',
  'open.para',
  'open.dialog',
  'open.ask',
] as const;
export const FormId = z.enum(FORM_IDS);
export type FormId = z.infer<typeof FormId>;

/** Khuôn luồng (Spec 6): Cả bài hoặc Từng đơn vị. */
export type Flow = 'batch' | 'sequence';
/** Kiểu chấm (Spec 7.1); `softKey` = Khóa mềm của 60145/60146. */
export type Grading = 'key' | 'scale' | 'rubric' | 'none' | 'softKey';
export type BaseType = 'choose' | 'order' | 'short' | 'repeat' | 'open';

/** Tham số hành vi chỉnh được ở Task Form trong giới hạn Spec (13.1c). */
export const paramFields = {
  stepMs: z.number().int().min(200).max(3000),
  nudgeMs: z.number().int().min(500).max(10000),
  viFromTry: z.number().int().min(1).max(3),
  display: z.enum(['table', 'box']),
  modes: z.array(InputMode).min(1),
  defaultMode: InputMode,
  pass: z.record(z.string(), z.number().int().min(0).max(100)),
  q2Sec: z.tuple([z.number().int().min(1), z.number().int().min(1)]),
  minWords: z.number().int().min(1).max(20),
};
export type ParamName = keyof typeof paramFields;
export type Params = { [K in ParamName]?: z.infer<(typeof paramFields)[K]> };

export interface FormDef {
  id: FormId;
  /** Tên tiếng Việt hiện ở Admin. */
  name: string;
  base: BaseType;
  flow: Flow;
  grading: Grading;
  textGroups: readonly TextGroup[];
  /** Tham số mặc định; chỉ các tham số có trong đây mới chỉnh được. */
  params: Params;
  /** Dạng có gợi ý 3 bậc do người soạn viết (Spec 13.3). */
  authoredHints: boolean;
}

/** Lược đồ tham số của một form: chỉ nhận đúng các tham số form có, mọi trường tùy chọn. */
export function paramsSchemaOf(def: FormDef) {
  const shape: Partial<Record<ParamName, z.ZodType>> = {};
  for (const name of Object.keys(def.params) as ParamName[]) {
    shape[name] = paramFields[name].optional();
  }
  return z.object(shape).strict();
}
