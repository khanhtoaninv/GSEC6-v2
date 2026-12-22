// Ô soạn của Sắp xếp · theo nhãn (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { generalHint, simField, type FormEditor } from '../../private/editor/fields';

const group = { labels: ['a', 'b'], key: ['a', 'b'], sentences: { a: PLACEHOLDER, b: PLACEHOLDER } };

const editor: FormEditor = {
  fields: [
    {
      kind: 'list',
      path: 'groups',
      min: 1,
      label: 'Dãy câu',
      item: 'Dãy',
      fields: [
        { kind: 'text', path: 'name', label: 'Tên dãy', optional: true },
        { kind: 'orderRows', path: '', label: 'Các câu theo thứ tự đúng', covers: ['labels', 'key', 'sentences', 'fixedFirst', 'placeHints'] },
        generalHint,
        simField,
      ],
      blank: group,
    },
  ],
  blank: { groups: [group] },
};
export default editor;
