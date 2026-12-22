// Ô soạn của Nói với AI (Spec 13.1b). Thời lượng câu 2 nằm ở tham số `q2Sec`.
import { PLACEHOLDER } from '../../common/public';
import { simField, type FormEditor } from '../../private/editor/fields';

const editor: FormEditor = {
  fields: [
    { kind: 'text', path: 'prompt', label: 'Câu hỏi chính', long: true },
    { kind: 'text', path: 'followUp', label: 'Câu hỏi thêm', long: true },
    { kind: 'text', path: 'time', label: 'Thời lượng câu chính (ví dụ 30–45 seconds)' },
    { kind: 'text', path: 'sourceTitle', label: 'Tiêu đề card nguồn', optional: true },
    { kind: 'select', path: 'sourceStyle', label: 'Kiểu card nguồn', options: [['list', 'Danh sách câu'], ['cards', 'Thẻ nhãn: nội dung'], ['paragraph', 'Đoạn văn']] },
    { kind: 'list', path: 'demoNotes', label: 'Card nguồn mẫu (khi học sinh chưa làm mã nguồn)', item: 'Dòng', fields: [], blank: PLACEHOLDER },
    {
      kind: 'list',
      path: 'rubric',
      label: 'Tiêu chí cho AI',
      item: 'Tiêu chí',
      fields: [
        { kind: 'text', path: 'criterion', label: 'Tiêu chí' },
        { kind: 'number', path: 'max', label: 'Mức tối đa', min: 1, max: 100, optional: true, help: 'Không bao giờ hiện cho học sinh.' },
      ],
      blank: { criterion: PLACEHOLDER },
    },
    { kind: 'text', path: 'aiInstructions', label: 'Hướng dẫn riêng cho AI', long: true, optional: true },
    simField,
  ],
  blank: { time: PLACEHOLDER, prompt: PLACEHOLDER, followUp: PLACEHOLDER, sourceStyle: 'list', demoNotes: [], rubric: [] },
};
export default editor;
