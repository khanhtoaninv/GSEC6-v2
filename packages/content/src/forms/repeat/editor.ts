// Ô soạn của Nói theo mẫu (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { audioField, type FormEditor } from '../../private/editor/fields';

const unit = { text: PLACEHOLDER, focus: [] };

const editor: FormEditor = {
  fields: [
    { kind: 'select', path: 'unitName', label: 'Tên đơn vị', options: [['Word', 'Word (từ)'], ['Sentence', 'Sentence (câu)'], ['Line', 'Line (dòng chant)']] },
    { kind: 'text', path: 'focusLabel', label: 'Trọng tâm âm' },
    {
      kind: 'list',
      path: 'units',
      min: 1,
      label: 'Chữ luyện đọc',
      item: 'Đơn vị',
      fields: [
        { kind: 'text', path: 'text', label: 'Chữ để đọc' },
        { kind: 'chips', path: 'focus', label: 'Từ trọng tâm' },
        { kind: 'text', path: 'vi', label: 'Dòng tiếng Việt (gợi ý bậc 3)', optional: true },
        { kind: 'number', path: 'sim.score', label: 'Giả lập · điểm', min: 0, max: 100, optional: true },
        { kind: 'chips', path: 'sim.weak', label: 'Giả lập · từ đọc yếu', optional: true },
        { kind: 'text', path: 'sim.tip', label: 'Giả lập · mẹo', optional: true },
      ],
      blank: unit,
    },
    { kind: 'dict', path: 'sounds', label: 'Nhóm âm', keyLabel: 'Âm', valueLabel: 'Các từ', value: 'chips' },
    { kind: 'dict', path: 'tips', label: 'Mẹo theo từ yếu', keyLabel: 'Từ', valueLabel: 'Mẹo (gợi ý bậc 1)', value: 'text' },
    audioField,
  ],
  blank: { unitName: 'Word', focusLabel: PLACEHOLDER, units: [unit], sounds: {}, tips: {} },
};
export default editor;
