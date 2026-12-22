// Task Form open-write: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Correction, PhraseGroup, Sim } from '../../common/private';
import { nonEmpty } from '../../common/public';
import { defineForm } from '../../private/formModule';
import { def, publicBody } from './public';

/** Quy tắc kiểm tra một khung: câu phải chứa ít nhất một cụm của nhóm. */
export const Rule = z.object({
  label: nonEmpty,
  phrases: PhraseGroup,
  message: z.string().optional(),
});

export const fullBody = publicBody.extend({
  frames: z
    .array(
      z.object({
        stem: nonEmpty,
        rules: z.array(Rule),
        correction: Correction.optional(),
        sim: Sim.optional(),
      }),
    )
    .min(1),
});

export default defineForm({
  def,
  publicBody,
  fullBody,
  unitTexts: (b) => b.frames.map((f) => f.stem),
  check(b, r) {
    b.frames.forEach((f, i) => {
      if (f.rules.length === 0) r.block(`body.frames.${i}.rules`, `Khung ${i + 1} chưa có quy tắc kiểm tra.`);
    });
  },
});
