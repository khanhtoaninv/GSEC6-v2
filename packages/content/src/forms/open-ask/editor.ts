// Ô soạn của Học sinh hỏi AI (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { generalHint, hintField, modeFields, simField, type FormEditor } from '../../private/editor/fields';

const field = { field: PLACEHOLDER, questionKeywords: [PLACEHOLDER], model: PLACEHOLDER, answer: PLACEHOLDER };

const editor: FormEditor = {
  fields: [
    ...modeFields,
    {
      kind: 'list',
      path: 'fields',
      min: 1,
      label: 'Thông tin phải hỏi',
      item: 'Trường',
      fields: [
        { kind: 'text', path: 'field', label: 'Tên trường' },
        { kind: 'chips', path: 'questionKeywords', label: 'Từ khóa nhận diện câu hỏi (có một cụm là đạt)', min: 1 },
        { kind: 'text', path: 'model', label: 'Câu hỏi mẫu' },
        { kind: 'text', path: 'answer', label: 'Câu trả lời của AI' },
        { kind: 'chips', path: 'accept', label: 'Câu hỏi chấp nhận nguyên văn', optional: true },
        hintField(),
        simField,
      ],
      blank: field,
    },
    generalHint,
  ],
  blank: { fields: [field] },
};
export default editor;
