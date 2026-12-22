// Task Form open-form: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Correction, PhraseGroup, Sim } from '../../common/private';
import { nonEmpty } from '../../common/public';
import { defineForm } from '../../private/formModule';
import { def, publicBody, publicField } from './public';

export const fullField = publicField.extend({
  /** Vai trò dòng khi kiểm (60154): chọn trường, sự kiện của trường, hoạt động. */
  role: z.enum(['school', 'fact', 'activity']).optional(),
  correction: Correction.optional(),
  sim: Sim.optional(),
});

export const fullBody = publicBody.extend({
  checkNote: z.string().optional(),
  fields: z.array(fullField).min(1),
  /** Kho chi tiết theo trường (60154): mỗi sự kiện, hoạt động là một nhóm cụm từ. */
  schools: z
    .array(
      z.object({
        name: nonEmpty,
        facts: z.array(PhraseGroup),
        activities: z.array(PhraseGroup),
      }),
    )
    .optional(),
});

export default defineForm({
  def,
  publicBody,
  fullBody,
  unitTexts: (b) => b.fields.map((f) => f.label),
  check(b, r) {
    b.fields.forEach((f, i) => {
      if (f.kind === 'choice' && (f.choices?.length ?? 0) < 2) {
        r.error(`body.fields.${i}.choices`, `Dòng ${i + 1} là dòng lựa chọn nhưng có ít hơn 2 lựa chọn.`);
      }
    });
    const roles = b.fields.map((f) => f.role).filter(Boolean);
    if (roles.length > 0) {
      if (!roles.includes('school')) r.error('body.fields', 'Có dòng kiểm theo trường nhưng thiếu dòng chọn trường.');
      if (!b.schools || b.schools.length === 0) r.block('body.schools', 'Chưa có kho chi tiết theo trường.');
      const choice = b.fields.find((f) => f.role === 'school')?.choices ?? [];
      for (const s of b.schools ?? []) {
        if (!choice.includes(s.name)) r.error('body.schools', `Trường "${s.name}" không có trong dòng chọn trường.`);
      }
    }
  },
});
