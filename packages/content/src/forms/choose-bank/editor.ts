// Ô soạn của Chọn · ngân hàng (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { audioField, displayField, generalHint, hintField, simField, type FormEditor } from '../../private/editor/fields';

const editor: FormEditor = {
  fields: [
    { kind: 'chips', path: 'bank', label: 'Ngân hàng lựa chọn', min: 2 },
    { kind: 'number', path: 'reuse', label: 'Số lần mỗi lựa chọn được dùng', min: 1, max: 60 },
    displayField,
    {
      kind: 'list',
      path: 'items',
      min: 1,
      label: 'Câu và đáp án',
      item: 'Câu',
      fields: [{ kind: 'pick', path: 'key', label: 'Đáp án', from: 'bank' }, hintField()],
      blank: { key: PLACEHOLDER },
      mirror: { path: 'fullLines', label: 'Câu đầy đủ' },
    },
    generalHint,
    audioField,
    simField,
  ],
  blank: { bank: [PLACEHOLDER, PLACEHOLDER], reuse: 1, items: [{ key: PLACEHOLDER }], fullLines: [PLACEHOLDER] },
};
export default editor;
