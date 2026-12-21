// Lọc Task đầy đủ thành bản công khai.
import { PublicTask } from '../public/task';
import { formModule } from './forms';
import type { TaskDoc } from './task';

/**
 * Lọc một Task đầy đủ thành bản công khai bằng LƯỢC ĐỒ CÔNG KHAI (danh sách cho phép):
 * trường nào không khai báo trong lược đồ công khai thì bị bỏ, kể cả trường thêm sau này.
 */
export function toPublic(doc: TaskDoc): PublicTask {
  const m = formModule(doc.form);
  const body = m.toPublicBody ? m.toPublicBody(doc.body) : m.publicBody.parse(doc.body);
  return PublicTask.parse({
    code: doc.code,
    title: doc.title,
    form: doc.form,
    intro: doc.intro,
    introVi: doc.introVi,
    link: doc.link,
    body,
  });
}
