// Lời sửa và từ khóa của một bài, gom về một hình cho việc sinh lời sửa và ô "Thử câu" (Spec 13.1a).
import type { Correction } from '../../common/private';
import { isPlaceholder } from '../report';
import type { TaskDoc } from '../task';
import { setPath } from './path';

export interface CorrectionSlot {
  /** Đường dẫn tới ô lời sửa, tính từ gốc Task. */
  path: string;
  value: Correction | undefined;
  /** Đề của ô này: khung câu, nhãn dòng hoặc tiêu chí. */
  prompt: string;
  /** Mỗi điều kiện một mục: tên và cụm từ tiêu biểu. */
  expect: { label: string; phrases: string[] }[];
}

/** Mọi ô lời sửa của bài, theo thứ tự hiện. Dạng không có lời sửa thì rỗng. */
export function correctionSlots(doc: TaskDoc): CorrectionSlot[] {
  switch (doc.form) {
    case 'open.write':
      return doc.body.frames.map((f, i) => ({ path: `body.frames.${i}.correction`, value: f.correction, prompt: f.stem, expect: f.rules.map((r) => ({ label: r.label, phrases: r.phrases })) }));
    case 'open.form':
      return doc.body.fields.flatMap((f, i) =>
        f.kind === 'choice' ? [] : [{ path: `body.fields.${i}.correction`, value: f.correction, prompt: f.label, expect: f.count ? [{ label: `${f.count} items`, phrases: [] }] : [] }],
      );
    case 'open.para':
      return doc.body.criteria.map((c, i) => ({ path: `body.criteria.${i}.correction`, value: c.correction, prompt: c.label, expect: c.keywords.map((g) => ({ label: c.short, phrases: g })) }));
    default:
      return [];
  }
}

const isEmpty = (c: Correction | undefined) => c === undefined || (isPlaceholder(c.en) && isPlaceholder(c.vi));

/** Ô chưa có lời sửa mà đề đã nhập: AI chỉ điền những ô này, không đè lời đã có. */
export const emptySlots = (doc: TaskDoc) => correctionSlots(doc).filter((s) => isEmpty(s.value) && !isPlaceholder(s.prompt));

/** Đường dẫn có số thứ tự: đi qua mảng mà không đổi bản cũ. */
function setDeep(owner: unknown, keys: string[], value: unknown): unknown {
  const [head = '', ...rest] = keys;
  if (Array.isArray(owner)) return owner.map((v, i) => (String(i) === head ? (rest.length ? setDeep(v, rest, value) : value) : v));
  const child = (owner as Record<string, unknown>)[head];
  return setPath(owner, head, rest.length ? setDeep(child, rest, value) : value);
}

export function putCorrections(doc: TaskDoc, items: readonly { path: string; value: Correction }[]): TaskDoc {
  return items.reduce<TaskDoc>((d, it) => setDeep(d, it.path.split('.'), it.value) as TaskDoc, doc);
}

/** Duyệt mọi lời AI nháp. */
export function approveAll(doc: TaskDoc): TaskDoc {
  return putCorrections(
    doc,
    correctionSlots(doc).flatMap((s) => (s.value?.status === 'ai_draft' ? [{ path: s.path, value: { ...s.value, status: 'approved' as const } }] : [])),
  );
}

export interface PhraseTest {
  label: string;
  /** Đạt khi mỗi nhóm có ít nhất một cụm khớp. */
  groups: string[][];
}

/** Các điều kiện chấm bằng từ khóa của bài, để thử một câu. */
export function phraseTests(doc: TaskDoc): PhraseTest[] {
  switch (doc.form) {
    case 'open.write':
      return doc.body.frames.flatMap((f, i) => f.rules.map((r) => ({ label: `Khung ${i + 1} · ${r.label}`, groups: [r.phrases] })));
    case 'open.para':
      return doc.body.criteria.map((c) => ({ label: c.short, groups: c.keywords }));
    case 'open.form':
      return (doc.body.schools ?? []).flatMap((s) => [...s.facts.map((g) => ({ label: `${s.name} · sự kiện`, groups: [g] })), ...s.activities.map((g) => ({ label: `${s.name} · hoạt động`, groups: [g] }))]);
    case 'open.dialog':
      return doc.body.questions.map((q) => ({ label: q.field, groups: [q.keywords] }));
    case 'open.ask':
      return doc.body.fields.map((f) => ({ label: f.field, groups: [f.questionKeywords] }));
    default:
      return [];
  }
}
