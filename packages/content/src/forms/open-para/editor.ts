// Ô soạn của Đoạn văn có checklist (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { correctionField, modeFields, simField, type FormEditor } from '../../private/editor/fields';

const criterion = { short: PLACEHOLDER, label: PLACEHOLDER, keywords: [] };

const editor: FormEditor = {
  fields: [
    { kind: 'text', path: 'cardTitle', label: 'Tiêu đề thẻ' },
    { kind: 'text', path: 'help', label: 'Hướng dẫn', long: true, blank: true },
    { kind: 'number', path: 'words.min', label: 'Số từ tối thiểu', min: 1, max: 500 },
    { kind: 'number', path: 'words.max', label: 'Số từ tối đa', min: 1, max: 500 },
    ...modeFields,
    {
      kind: 'list',
      path: 'criteria',
      min: 1,
      label: 'Tiêu chí',
      item: 'Tiêu chí',
      fields: [
        { kind: 'text', path: 'short', label: 'Tên ngắn' },
        { kind: 'text', path: 'label', label: 'Nhãn đầy đủ' },
        { kind: 'groups', path: 'keywords', label: 'Từ khóa (phải đạt mọi nhóm)' },
        { kind: 'text', path: 'example', label: 'Ví dụ', optional: true },
        { kind: 'text', path: 'message', label: 'Câu nhắc', optional: true },
        correctionField,
      ],
      blank: criterion,
    },
    simField,
  ],
  blank: { cardTitle: PLACEHOLDER, help: '', words: { min: 40, max: 50 }, criteria: [criterion] },
};
export default editor;
