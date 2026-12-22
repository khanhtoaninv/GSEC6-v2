// Ô soạn của Sắp xếp · mảnh từ (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { generalHint, hintField, modeFields, simField, unitField, whyField, type FormEditor } from '../../private/editor/fields';

const item = { key: PLACEHOLDER, pieces: [PLACEHOLDER, PLACEHOLDER] };

const editor: FormEditor = {
  fields: [
    unitField,
    ...modeFields,
    {
      kind: 'list',
      path: 'items',
      min: 1,
      label: 'Câu',
      item: 'Câu',
      fields: [
        { kind: 'text', path: 'key', label: 'Câu đúng' },
        { kind: 'chips', path: 'pieces', label: 'Các mảnh', min: 2 },
        { kind: 'chips', path: 'accept', label: 'Cách viết khác vẫn đúng', optional: true },
        hintField(),
        whyField,
        simField,
      ],
      blank: item,
    },
    generalHint,
  ],
  blank: { unit: 'Sentence', items: [item] },
};
export default editor;
