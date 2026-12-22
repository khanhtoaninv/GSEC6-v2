// Ô soạn của Viết theo khung (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { correctionField, modeFields, simField, type FormEditor } from '../../private/editor/fields';

const frame = { stem: PLACEHOLDER, rules: [] };

const editor: FormEditor = {
  fields: [
    ...modeFields,
    {
      kind: 'list',
      path: 'frames',
      min: 1,
      label: 'Khung câu',
      item: 'Khung',
      fields: [
        { kind: 'text', path: 'stem', label: 'Khung mở đầu' },
        {
          kind: 'list',
          path: 'rules',
          label: 'Quy tắc kiểm tra',
          item: 'Quy tắc',
          fields: [
            { kind: 'text', path: 'label', label: 'Tên quy tắc' },
            { kind: 'chips', path: 'phrases', label: 'Từ khóa (có một cụm là đạt)', min: 1 },
            { kind: 'text', path: 'message', label: 'Câu nhắc', optional: true },
          ],
          blank: { label: PLACEHOLDER, phrases: [PLACEHOLDER] },
        },
        correctionField,
        simField,
      ],
      blank: frame,
    },
  ],
  blank: { frames: [frame] },
};
export default editor;
