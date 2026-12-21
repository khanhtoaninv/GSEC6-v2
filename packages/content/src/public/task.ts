// Lược đồ bản công khai của một Task.
import { z } from 'zod';
import { Intro, Link, nonEmpty } from '../common/public';
import { PUBLIC_FORMS } from './forms';

const publicBase = {
  code: z.string().regex(/^\d{5}$/),
  title: nonEmpty,
  intro: Intro,
  introVi: z.string(),
  link: Link.optional(),
};

function variant<F extends keyof typeof PUBLIC_FORMS>(form: F) {
  return z.object({
    ...publicBase,
    form: z.literal(form),
    body: PUBLIC_FORMS[form].publicBody,
  });
}

/**
 * Bản công khai của một Task: thứ duy nhất App học sinh nhận được (Kế hoạch v1 2.4).
 * Chữ và tham số Task Form (đã ghép 3 lớp) do API gửi kèm, không nằm trong bản này.
 */
export const PublicTask = z.discriminatedUnion('form', [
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
export type PublicTask = z.infer<typeof PublicTask>;
