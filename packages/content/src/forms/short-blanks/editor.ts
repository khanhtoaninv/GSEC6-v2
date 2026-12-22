// Ô soạn của Trả lời ngắn · điền chỗ trống (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { generalHint, hintField, simField, type FormEditor } from '../../private/editor/fields';

const item = { blanks: 1, accept: [[]] };

const editor: FormEditor = {
  fields: [
    {
      kind: 'list',
      path: 'items',
      min: 1,
      label: 'Câu và đáp án',
      item: 'Câu',
      fields: [{ kind: 'blanks', path: '', label: 'Đáp án chấp nhận theo chỗ trống', covers: ['blanks', 'accept'] }, hintField()],
      blank: item,
      mirror: { path: 'fullLines', label: 'Câu đầy đủ' },
    },
    generalHint,
    simField,
  ],
  blank: { items: [item], fullLines: [PLACEHOLDER] },
};
export default editor;
