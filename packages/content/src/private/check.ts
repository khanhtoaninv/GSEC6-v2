// Kiểm Task trước khi lưu và xuất bản (Spec 13.3).
import { parseTaskCode } from '@gsec/codes';
import { paramsSchemaOf } from '../public/formDef';
import { formDef } from '../public/forms';
import { formTextKeys, validateText } from '../public/texts/catalog';
import { formModule } from './forms';
import type { PrivateAudio } from '../common/private';
import { Report, isPlaceholder, type Issue } from './report';
import { TaskDoc } from './task';
import { aiDraftPaths, droppedKeys, placeholderPaths, unfinishedCorrections } from './walk';

export interface CheckContext {
  /** Mã của mọi Task hiện có, để kiểm mã liên kết tồn tại. Bỏ trống thì không kiểm. */
  codes?: ReadonlySet<string>;
  /** Nơi xuất bản: production chặn nội dung giả định (Spec 13.3); dev nhận cả lời sửa AI nháp (Q3 của GĐ3). */
  target?: 'dev' | 'staging' | 'production';
}

export interface CheckResult {
  /** Không có lỗi cấu trúc: lưu nháp được. */
  valid: boolean;
  /** Không lỗi và không việc chặn: xuất bản được. */
  publishable: boolean;
  issues: Issue[];
  task?: TaskDoc;
}

/**
 * Kiểm một Task (Spec 13.3), dùng chung cho Admin, API và lệnh `content:check`.
 * Trả về lỗi cấu trúc (`error`) và việc chặn xuất bản (`block`).
 */
export function checkTask(input: unknown, ctx: CheckContext = {}): CheckResult {
  const r = new Report();
  const parsed = TaskDoc.safeParse(input);
  if (!parsed.success) {
    for (const iss of parsed.error.issues) r.error(iss.path.join('.'), iss.message);
    return finish(r);
  }
  const task = parsed.data;
  for (const path of droppedKeys(input, task)) r.error(path, 'Trường lạ, lược đồ không có.');

  const addr = parseTaskCode(task.code);
  if (!addr) r.error('code', `Task ID "${task.code}" không hợp lệ (Khối 6–9, Unit 1–99, Lesson 1–9, Task 1–9).`);

  checkOverrides(task, r);
  checkLinks(task, ctx, r);
  formModule(task.form).check(task.body, r);
  checkAudio(task, r);

  const holes = placeholderPaths(task);
  if (holes.length > 0) r.block(holes[0] as string, `Còn ${holes.length} chỗ chưa nhập.`);
  for (const p of unfinishedCorrections(task)) r.block(p, 'Lời sửa còn dấu "…", cần viết lại.');
  if (ctx.target !== 'dev') {
    for (const p of aiDraftPaths(task)) r.block(p, 'Lời sửa còn là AI nháp, cần duyệt.');
  }
  if (task.provisional.flag && ctx.target === 'production') {
    r.block('provisional.flag', 'Nội dung giả định không được xuất bản lên production.');
  }
  return finish(r, task);
}

function checkOverrides(task: TaskDoc, r: Report): void {
  if (!task.overrides) return;
  const def = formDef(task.form);
  const allowed = new Set<string>(formTextKeys(def.textGroups));
  for (const [key, value] of Object.entries(task.overrides.texts ?? {})) {
    if (!allowed.has(key)) {
      r.error(`overrides.texts.${key}`, `Khóa chữ "${key}" không thuộc Task Form này.`);
      continue;
    }
    for (const p of validateText(key, value)) {
      r.error(`overrides.texts.${key}`, `Chữ ghi đè không hợp lệ (${p.kind}).`);
    }
  }
  const params = paramsSchemaOf(def).safeParse(task.overrides.params ?? {});
  if (!params.success) {
    for (const iss of params.error.issues) r.error(`overrides.params.${iss.path.join('.')}`, iss.message);
  }
}

function checkLinks(task: TaskDoc, ctx: CheckContext, r: Report): void {
  for (const kind of ['saveFor', 'from'] as const) {
    const target = task.link?.[kind];
    if (target === undefined) continue;
    if (!parseTaskCode(target)) r.error(`link.${kind}`, `Mã liên kết "${target}" không hợp lệ.`);
    else if (target === task.code) r.error(`link.${kind}`, 'Task không liên kết với chính nó.');
    else if (ctx.codes && !ctx.codes.has(target)) {
      r.block(`link.${kind}`, `Mã liên kết ${target} chưa có trong Kho Task.`);
    }
  }
  if (task.form === 'open.talk' && !task.link?.from) {
    r.block('link.from', 'Nói với AI chưa có mã nguồn.');
  }
}

/** Audio phải chia đoạn; bài nghe phải có chữ từng đoạn (Spec 13.3). Bài Nói theo mẫu lấy chữ ở từng đơn vị. */
function checkAudio(task: TaskDoc, r: Report): void {
  const audio = (task.body as { audio?: PrivateAudio }).audio;
  if (!audio) return;
  if (audio.segments.length === 0) r.block('body.audio', 'Audio chưa chia đoạn.');
  audio.segments.forEach((s, i) => {
    if (s.end <= s.start) r.block(`body.audio.segments.${i}`, `Đoạn ${i + 1}: mốc kết thúc phải sau mốc bắt đầu.`);
    if (task.form !== 'repeat' && isPlaceholder(s.script)) r.block(`body.audio.segments.${i}`, `Đoạn ${i + 1} chưa có chữ (script).`);
  });
}

function finish(r: Report, task?: TaskDoc): CheckResult {
  const valid = !r.issues.some((i) => i.level === 'error');
  const publishable = valid && r.issues.length === 0;
  return task ? { valid, publishable, issues: r.issues, task } : { valid, publishable, issues: r.issues };
}
