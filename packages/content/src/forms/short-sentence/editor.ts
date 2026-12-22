// Ô soạn của Trả lời ngắn · viết câu (Spec 13.1b).
import { generalHint, hintField, modeFields, simField, unitField, whyField, type FormEditor } from '../../private/editor/fields';

const item = { accept: [] };

const editor: FormEditor = {
  fields: [
    unitField,
    ...modeFields,
    {
      kind: 'list',
      path: 'items',
      min: 1,
      label: 'Câu và đáp án',
      item: 'Câu',
      fields: [{ kind: 'chips', path: 'accept', label: 'Đáp án chấp nhận', help: 'Cụm đầu tiên là câu hiện ở See details.' }, hintField(), whyField, simField],
      blank: item,
    },
    generalHint,
  ],
  blank: { unit: 'Sentence', items: [item] },
};
export default editor;
