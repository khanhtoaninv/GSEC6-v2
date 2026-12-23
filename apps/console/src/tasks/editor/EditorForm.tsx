// Biểu mẫu nội dung của một bài: phần chung, các ô theo Task Form, lời sửa, liên kết, chữ riêng, dữ liệu giả định.
import { formDef } from '@gsec/content';
import { COMMON_FIELDS, FORM_EDITORS, type Issue, type TaskDetail, type TaskDoc, type TaskRow } from '@gsec/content/private';
import type { ReactNode } from 'react';
import type { Api } from '../../app/apiClient';
import { Corrections, TrySentence } from './Authored';
import { CheckBox } from './fields/basic';
import { Chips } from './fields/Chips';
import { Fields } from './fields/Fields';
import type { Env, Obj } from './fields/env';
import { Links, type LinkActions } from './Links';
import { Overrides } from './Overrides';
import { jumpToField, type PartId } from './parts';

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

/** Một phần của biểu mẫu, đích của mục lục. */
export function Part({ id, children }: { id: PartId; children: ReactNode }) {
  return (
    <div id={`part-${id}`} className="part" tabIndex={-1}>
      {children}
    </div>
  );
}

export function EditorForm({ api, doc, onDoc, issues, detail, rows, base, links }: EditorFormProps) {
  const env: Env = { api, body: doc.body as Obj, issues, taskId: detail?.id ?? null };
  const { flag, notes } = doc.provisional;
  return (
    <div className="editor__form">
      <Part id="common">
        <h3>Thông tin chung</h3>
        <Fields fields={COMMON_FIELDS} owner={doc as unknown as Obj} path="" env={env} onChange={(d) => onDoc(d as unknown as TaskDoc)} />
      </Part>
      <Part id="body">
        <h3>Nội dung · {formDef(doc.form).name}</h3>
        <Fields fields={FORM_EDITORS[doc.form].fields} owner={doc.body as Obj} path="body" env={env} onChange={(body) => onDoc({ ...doc, body } as TaskDoc)} />
      </Part>
      <Part id="fixes">
        <Corrections api={api} doc={doc} onDoc={onDoc} />
      </Part>
      <TrySentence api={api} doc={doc} />
      <Part id="links">
        <Links doc={doc} detail={detail} rows={rows} env={env} onDoc={onDoc} actions={links} />
      </Part>
      <Part id="own">
        <Overrides doc={doc} base={base} env={env} onDoc={onDoc} />
      </Part>
      <Part id="assumed">
        <details className="group" data-path="provisional">
          <summary>Dữ liệu giả định{flag ? ' (đang đánh dấu)' : ''}</summary>
          <CheckBox label="Bài còn dữ liệu giả định: không xuất bản được lên production" checked={flag} onChange={(v) => onDoc({ ...doc, provisional: { flag: v, notes } })} />
          <Chips label="Ghi chú" value={notes} onChange={(v) => onDoc({ ...doc, provisional: { flag, notes: v ?? [] } })} />
        </details>
      </Part>
    </div>
  );
}

/** Danh sách việc cần sửa, mở sẵn; bấm một việc là tới đúng ô. Câu trùng ở nhiều ô thì đánh số để tới được từng ô. */
export function IssueList({ issues }: { issues: Issue[] }) {
  if (issues.length === 0) return null;
  const same = (i: Issue) => issues.filter((x) => x.message === i.message);
  return (
    <details className="group" open>
      <summary>{issues.length} việc cần sửa trước khi xuất bản</summary>
      <ul className="issues issues--jump">
        {issues.map((i, k) => {
          const twins = same(i);
          return (
            <li key={k}>
              <button type="button" className="linkbtn" onClick={() => jumpToField(i.path)}>
                {i.message}
                {twins.length > 1 && ` (${twins.indexOf(i) + 1}/${twins.length})`}
              </button>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
