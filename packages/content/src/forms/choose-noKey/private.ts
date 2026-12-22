// Task Form choose-noKey: lược đồ đầy đủ (có đáp án) và kiểm tra riêng.
import { defineForm } from '../../private/formModule';
import { def, publicBody } from './public';

/** Dạng không có khóa: phần riêng trùng phần công khai. */
export const fullBody = publicBody;

export default defineForm({
  def,
  publicBody,
  fullBody,
  unitTexts: () => [],
  check(b, r) {
    if (new Set(b.options).size !== b.options.length) r.error('body.options', 'Có lựa chọn trùng nhau.');
  },
});
