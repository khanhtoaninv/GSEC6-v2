// Ô soạn của Biểu mẫu thẻ (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { correctionField, simField, type FormEditor } from '../../private/editor/fields';

const field = { label: PLACEHOLDER, kind: 'text' };

const editor: FormEditor = {
  fields: [
    { kind: 'text', path: 'cardTitle', label: 'Tiêu đề thẻ' },
    { kind: 'text', path: 'help', label: 'Lời hướng dẫn', long: true, blank: true },
    { kind: 'text', path: 'checkNote', label: 'Ghi chú kiểm tra (chỉ người soạn thấy)', long: true, optional: true },
    {
      kind: 'list',
      path: 'fields',
      min: 1,
      label: 'Các dòng',
      item: 'Dòng',
      fields: [
        { kind: 'text', path: 'label', label: 'Nhãn dòng' },
        { kind: 'select', path: 'kind', label: 'Loại', options: [['text', 'Ô chữ'], ['choice', 'Chọn một']] },
        { kind: 'chips', path: 'choices', label: 'Lựa chọn (loại Chọn một)', optional: true },
        { kind: 'number', path: 'count', label: 'Số mục yêu cầu', min: 1, max: 9, optional: true },
        { kind: 'select', path: 'role', label: 'Kiểm theo kho chi tiết', none: 'Không', options: [['school', 'Dòng chọn trường'], ['fact', 'Sự kiện của trường'], ['activity', 'Hoạt động của trường']] },
        correctionField,
        simField,
      ],
      blank: field,
    },
    {
      kind: 'list',
      path: 'schools',
      label: 'Kho chi tiết theo trường',
      item: 'Trường',
      optional: true,
      fields: [
        { kind: 'text', path: 'name', label: 'Tên trường (đúng chữ ở dòng chọn trường)' },
        { kind: 'groups', path: 'facts', label: 'Sự kiện hợp lệ' },
        { kind: 'groups', path: 'activities', label: 'Hoạt động hợp lệ' },
      ],
      blank: { name: PLACEHOLDER, facts: [], activities: [] },
    },
  ],
  blank: { cardTitle: PLACEHOLDER, help: '', fields: [field] },
};
export default editor;
