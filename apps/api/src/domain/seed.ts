// Dựng dòng D1 từ tệp nội dung cho lệnh nạp (pnpm seed).
import { parseTaskCode } from '@gsec/codes';
import { FORM_DEFS, resolveFormTexts } from '@gsec/content';
import { checkTask, type TaskDoc } from '@gsec/content/private';
import type * as schema from '../db/schema';
import { toStored } from './links';

type Row<T extends { $inferInsert: unknown }> = T['$inferInsert'];

export interface SeedRows {
  units: Row<typeof schema.unit>[];
  tasks: Row<typeof schema.task>[];
  versions: Row<typeof schema.taskVersion>[];
  formVersions: Row<typeof schema.taskFormVersion>[];
  warnings: string[];
}

/** Tên Unit có sẵn của dữ liệu nạp ban đầu (Spec 3.2). Unit khác để trống tên. */
const KNOWN_UNITS: Record<string, string> = { '6-1': 'My New School' };

/**
 * Dựng các dòng D1 từ tệp nội dung (Kế hoạch v2 bước 0.7):
 * sinh `id` cho mỗi Task, đổi liên kết sang `task.id`, nạp chữ Task Form làm phiên bản 1.
 * Bài xuất bản được theo Spec 13.3 ở môi trường `target` thì `published`, còn lại `draft`
 * (`dev` nhận cả lời sửa AI nháp, Q3 của GĐ3).
 */
export function buildSeed(docs: TaskDoc[], now: number, target: 'dev' | 'staging' = 'staging'): SeedRows {
  const newId = () => crypto.randomUUID();
  const rows: SeedRows = { units: [], tasks: [], versions: [], formVersions: [], warnings: [] };
  const idByCode = new Map(docs.map((d) => [d.code, newId()]));
  const codes = new Set(idByCode.keys());
  const units = new Set<string>();

  for (const doc of docs) {
    const addr = parseTaskCode(doc.code);
    if (!addr) throw new Error(`Mã không hợp lệ: ${doc.code}`);
    const check = checkTask(doc, { codes, target });
    if (!check.valid) throw new Error(`${doc.code} có lỗi cấu trúc; chạy pnpm content:check.`);
    const taskId = idByCode.get(doc.code) as string;
    const { content, unresolved } = toStored(doc, idByCode);
    for (const c of unresolved) rows.warnings.push(`${doc.code}: liên kết tới ${c} chưa có, bỏ khỏi nội dung nạp.`);
    const unitKey = `${addr.grade}-${addr.unit}`;
    if (!units.has(unitKey)) {
      units.add(unitKey);
      rows.units.push({ id: newId(), grade: addr.grade, unitNo: addr.unit, name: KNOWN_UNITS[unitKey] ?? null });
    }
    rows.tasks.push({
      id: taskId,
      code: doc.code,
      grade: addr.grade,
      unitNo: addr.unit,
      lesson: addr.lesson,
      taskNo: addr.taskNo,
      title: doc.title,
      formId: doc.form,
      optional: doc.optional ?? false,
      status: check.publishable ? 'published' : 'draft',
      createdAt: now,
      updatedAt: now,
    });
    rows.versions.push({
      id: newId(),
      taskId,
      version: 1,
      content,
      provisional: doc.provisional.flag,
      publishedAt: check.publishable ? now : null,
      createdAt: now,
    });
  }
  for (const def of FORM_DEFS) {
    rows.formVersions.push({
      id: newId(),
      formId: def.id,
      version: 1,
      texts: resolveFormTexts(def),
      params: def.params,
      status: 'published',
      publishedAt: now,
      createdAt: now,
    });
  }
  return rows;
}
