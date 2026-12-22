// Ô soạn của Chọn · ma trận (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { audioField, displayField, generalHint, hintField, simField, type FormEditor } from '../../private/editor/fields';

const editor: FormEditor = {
  fields: [
    { kind: 'chips', path: 'labels', label: 'Nhãn cột', min: 2 },
    { kind: 'chips', path: 'labelSub', label: 'Nhãn phụ cột', optional: true, help: 'Theo thứ tự nhãn cột, ví dụ tên đầy đủ của a, b, c.' },
    displayField,
    {
      kind: 'list',
      path: 'items',
      min: 1,
      label: 'Câu và đáp án',
      item: 'Câu',
      fields: [{ kind: 'pick', path: 'key', label: 'Đáp án', from: 'labels' }, hintField()],
      blank: { key: PLACEHOLDER },
      mirror: { path: 'fullLines', label: 'Câu đầy đủ' },
    },
    generalHint,
    audioField,
    simField,
  ],
  blank: { labels: ['a', 'b', 'c'], items: [{ key: PLACEHOLDER }], fullLines: [PLACEHOLDER] },
};
export default editor;
