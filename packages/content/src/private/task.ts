// Lược đồ Task đầy đủ (tệp nội dung, có đáp án).
import { z } from 'zod';
import { Provisional, SourceRef } from '../common/private';
import { Intro, Link, Overrides, nonEmpty } from '../common/public';
import { FORM_MODULES } from './forms';

const fullBase = {
  /** Mã 5 số. Trong D1 chỉ là thuộc tính của task; khóa là task.id (ADR 0005). */
  code: z.string().regex(/^\d{5}$/),
  title: nonEmpty,
  optional: z.boolean().optional(),
  intro: Intro,
  introVi: z.string(),
  /** Nhãn kỹ năng cho báo cáo. */
  tag: z.string(),
  link: Link.optional(),
  /** Chỉ để truy nguồn, App không hiện và không dùng (Spec 3.4). */
  sourceRef: SourceRef.optional(),
  provisional: Provisional,
  overrides: Overrides.optional(),
};

function variant<F extends keyof typeof FORM_MODULES>(form: F) {
  return z
    .object({
      ...fullBase,
      form: z.literal(form),
      body: FORM_MODULES[form].fullBody as (typeof FORM_MODULES)[F]['fullBody'],
    })
    .strict();
}

/** Một Task đầy đủ (tệp nội dung, nội dung `task_version`): có đáp án, chỉ ở máy chủ và Admin. */
export const TaskDoc = z.discriminatedUnion('form', [
  variant('choose.matrix'),
  variant('choose.bank'),
  variant('choose.noKey'),
  variant('order.label'),
  variant('order.pieces'),
  variant('short.blanks'),
  variant('short.sentence'),
  variant('repeat'),
  variant('open.write'),
  variant('open.talk'),
  variant('open.form'),
  variant('open.para'),
  variant('open.dialog'),
  variant('open.ask'),
]);
export type TaskDoc = z.infer<typeof TaskDoc>;
