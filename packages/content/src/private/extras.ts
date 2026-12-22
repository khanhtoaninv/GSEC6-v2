// Kho nội dung phụ (Spec 13.1 mục 4): câu trả lời của Coach, kho chi tiết theo trường, cách viết được chấp nhận, mẹo âm.
// Chỉ gom để xem; sửa ở trình soạn của từng bài.
import { isPlaceholder } from './report';
import type { TaskDoc } from './task';

export const EXTRA_KINDS = {
  answers: 'Câu trả lời của Coach',
  facts: 'Kho chi tiết theo trường',
  accept: 'Cách viết được chấp nhận',
  sounds: 'Nhóm âm và mẹo âm',
} as const;
export type ExtraKind = keyof typeof EXTRA_KINDS;

export interface Extra {
  kind: ExtraKind;
  rows: { label: string; values: string[] }[];
}
export interface ExtraTask {
  id: string;
  code: string;
  title: string;
  extras: Extra[];
}

function collect(doc: TaskDoc): Extra[] {
  switch (doc.form) {
    case 'open.ask':
      return [
        { kind: 'answers', rows: doc.body.fields.map((f) => ({ label: f.model, values: [f.answer] })) },
        { kind: 'accept', rows: doc.body.fields.map((f) => ({ label: f.field, values: [...(f.accept ?? []), ...f.questionKeywords] })) },
      ];
    case 'open.dialog':
      return [{ kind: 'accept', rows: doc.body.questions.map((q) => ({ label: q.q, values: q.keywords })) }];
    case 'open.form':
      return [
        {
          kind: 'facts',
          rows: (doc.body.schools ?? []).flatMap((s) => [
            { label: `${s.name} · chi tiết`, values: s.facts.map((g) => g.join(' / ')) },
            { label: `${s.name} · hoạt động`, values: s.activities.map((g) => g.join(' / ')) },
          ]),
        },
      ];
    case 'order.pieces':
      return [{ kind: 'accept', rows: doc.body.items.map((it) => ({ label: it.key, values: it.accept ?? [] })) }];
    case 'short.sentence':
      return [{ kind: 'accept', rows: doc.body.items.map((it, i) => ({ label: `Câu ${i + 1}`, values: it.accept })) }];
    case 'short.blanks':
      return [{ kind: 'accept', rows: doc.body.items.flatMap((it, i) => it.accept.map((list, k) => ({ label: it.accept.length > 1 ? `Câu ${i + 1}, chỗ ${k + 1}` : `Câu ${i + 1}`, values: list }))) }];
    case 'repeat':
      return [
        {
          kind: 'sounds',
          rows: [...Object.entries(doc.body.sounds).map(([sound, words]) => ({ label: sound, values: words })), ...Object.entries(doc.body.tips).map(([word, tip]) => ({ label: word, values: [tip] }))],
        },
      ];
    default:
      return [];
  }
}

/** Nội dung phụ của một bài; dòng và nhóm chưa nhập gì thì bỏ. */
export function extrasOf(doc: TaskDoc): Extra[] {
  return collect(doc)
    .map((e) => ({ ...e, rows: e.rows.map((r) => ({ ...r, values: r.values.filter((v) => !isPlaceholder(v)) })).filter((r) => r.values.length > 0) }))
    .filter((e) => e.rows.length > 0);
}
