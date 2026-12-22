// Biểu mẫu nội dung của một bài: phần chung, các ô theo Task Form, lời sửa, liên kết, chữ riêng, dữ liệu giả định.
import { formDef } from '@gsec/content';
import { COMMON_FIELDS, FORM_EDITORS, type Issue, type TaskDetail, type TaskDoc, type TaskRow } from '@gsec/content/private';
import type { Api } from '../../app/apiClient';
import { Corrections, TrySentence } from './Authored';
import { CheckBox } from './fields/basic';
import { Chips } from './fields/Chips';
import { Fields } from './fields/Fields';
import type { Env, Obj } from './fields/env';
import { Links, type LinkActions } from './Links';
import { Overrides } from './Overrides';

export interface EditorFormProps {
  api: Api;
  doc: TaskDoc;
  onDoc: (d: TaskDoc) => void;
  issues: Issue[];
  /** Bài đang có; bài đang tạo thì null. */
  detail: TaskDetail | null;
  rows: TaskRow[];
  base: { texts: Record<string, string>; params: Record<string, unknown> };
  links: LinkActions | null;
}

export function EditorForm({ api, doc, onDoc, issues, detail, rows, base, links }: EditorFormProps) {
  const env: Env = { api, body: doc.body as Obj, issues, taskId: detail?.id ?? null };
  const { flag, notes } = doc.provisional;
  return (
    <div className="editor__form">
      <h3>Thông tin chung</h3>
      <Fields fields={COMMON_FIELDS} owner={doc as unknown as Obj} path="" env={env} onChange={(d) => onDoc(d as unknown as TaskDoc)} />
      <h3>Nội dung · {formDef(doc.form).name}</h3>
      <Fields fields={FORM_EDITORS[doc.form].fields} owner={doc.body as Obj} path="body" env={env} onChange={(body) => onDoc({ ...doc, body } as TaskDoc)} />
      <Corrections api={api} doc={doc} onDoc={onDoc} />
      <TrySentence api={api} doc={doc} />
      <Links doc={doc} detail={detail} rows={rows} env={env} onDoc={onDoc} actions={links} />
      <Overrides doc={doc} base={base} env={env} onDoc={onDoc} />
      <details className="group">
        <summary>Dữ liệu giả định{flag ? ' (đang đánh dấu)' : ''}</summary>
        <CheckBox label="Bài còn dữ liệu giả định: không xuất bản được lên production" checked={flag} onChange={(v) => onDoc({ ...doc, provisional: { flag: v, notes } })} />
        <Chips label="Ghi chú" value={notes} onChange={(v) => onDoc({ ...doc, provisional: { flag, notes: v ?? [] } })} />
      </details>
    </div>
  );
}

/** Danh sách việc cần sửa, gộp câu trùng. */
export function IssueList({ issues }: { issues: Issue[] }) {
  const texts = [...new Set(issues.map((i) => i.message))];
  if (texts.length === 0) return <p className="notice small">Đủ điều kiện xuất bản.</p>;
  return (
    <details className="group">
      <summary>{texts.length} việc cần sửa trước khi xuất bản</summary>
      <ul className="issues">
        {texts.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </details>
  );
}
