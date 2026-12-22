// Task Form order-label: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { z } from 'zod';
import { Hint, Sim } from '../../common/private';
import { defineForm } from '../../private/formModule';
import { hintComplete } from '../../private/report';
import { placesOf } from '../../public/places';
import { def, publicBody, publicGroup } from './public';

export const fullGroup = publicGroup.omit({ fixedLabel: true }).extend({
  /** Thứ tự đúng, ghi bằng nhãn. */
  key: z.array(z.string()).min(2),
  sentences: z.record(z.string(), z.string()),
  /** Gợi ý chung của dãy (3 bậc). */
  h: Hint.optional(),
  /** Gợi ý theo vị trí (Spec 8.2): phần tử i dùng cho vị trí i + 1. Vị trí cố định để trống. */
  placeHints: z.array(Hint).optional(),
  sim: Sim.optional(),
});

export const fullBody = z.object({ groups: z.array(fullGroup).min(1) });

export default defineForm({
  def,
  publicBody,
  fullBody,
  toPublicBody: (b) =>
    publicBody.parse({
      groups: b.groups.map((g) => ({
        ...g,
        fixedLabel: g.fixedFirst ? g.key[0] : undefined,
      })),
    }),
  unitTexts: (b) =>
    placesOf(b.groups).map(({ group, place }) => {
      const g = b.groups[group];
      const sentence = g?.sentences[g.key[place - 1] ?? ''] ?? '';
      return `${g?.name ? `${g.name} · ` : ''}${place}. ${sentence}`;
    }),
  check(b, r) {
    b.groups.forEach((g, i) => {
      const p = `body.groups.${i}`;
      const sameSet =
        g.key.length === g.labels.length &&
        new Set(g.key).size === g.key.length &&
        g.key.every((k) => g.labels.includes(k));
      if (!sameSet) r.error(`${p}.key`, `Dãy ${i + 1}: thứ tự đúng phải dùng đủ mỗi nhãn một lần.`);
      for (const label of g.labels) {
        if (!(label in g.sentences)) r.error(`${p}.sentences`, `Dãy ${i + 1}: thiếu câu của nhãn "${label}".`);
      }
      const start = g.fixedFirst ? 1 : 0;
      const places = g.placeHints ?? [];
      const placesOk =
        places.length === g.labels.length && places.slice(start).every((h) => hintComplete(h));
      if (!hintComplete(g.h) && !placesOk) {
        r.block(`${p}.h`, `Dãy ${i + 1} chưa có gợi ý đủ 3 bậc (chung hoặc theo từng vị trí).`);
      }
      if (g.placeHints && g.placeHints.length !== g.labels.length) {
        r.error(`${p}.placeHints`, `Dãy ${i + 1}: gợi ý theo vị trí phải có ${g.labels.length} phần tử.`);
      }
    });
  },
});
