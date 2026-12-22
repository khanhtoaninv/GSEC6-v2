// Ô soạn của Chọn không khóa (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import type { FormEditor } from '../../private/editor/fields';

const editor: FormEditor = {
  fields: [
    { kind: 'chips', path: 'options', label: 'Lựa chọn', min: 2 },
    { kind: 'flag', path: 'allowOther', label: 'Cho viết ý khác' },
  ],
  blank: { options: [PLACEHOLDER, PLACEHOLDER], allowOther: false },
};
export default editor;
