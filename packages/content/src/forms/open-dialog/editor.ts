// Ô soạn của Hỏi–đáp theo thẻ (Spec 13.1b).
import { PLACEHOLDER } from '../../common/public';
import { generalHint, hintField, modeFields, simField, type FormEditor } from '../../private/editor/fields';

const question = { q: PLACEHOLDER, field: PLACEHOLDER, keywords: [PLACEHOLDER], model: PLACEHOLDER };

const editor: FormEditor = {
  fields: [
    { kind: 'text', path: 'how', label: 'Mô tả cách làm', long: true },
    ...modeFields,
    {
      kind: 'list',
      path: 'questions',
      min: 1,
      label: 'Câu hỏi của Coach',
      item: 'Câu hỏi',
      fields: [
        { kind: 'text', path: 'q', label: 'Câu hỏi' },
        { kind: 'text', path: 'field', label: 'Trường trên thẻ' },
        { kind: 'chips', path: 'keywords', label: 'Từ khóa chấp nhận (có một cụm là đạt)', min: 1 },
        { kind: 'text', path: 'model', label: 'Câu mẫu' },
        hintField(),
        simField,
      ],
      blank: question,
    },
    generalHint,
  ],
  blank: { how: PLACEHOLDER, questions: [question] },
};
export default editor;
