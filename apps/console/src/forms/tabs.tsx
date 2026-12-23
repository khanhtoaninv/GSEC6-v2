// Bốn phần của trang Task Form: chữ, tham số, cấu trúc trường (chỉ xem), mã đang dùng.
import { FORM_TEXTS, TEXT_GROUPS, formTextKeys, type FormDef, type FormId, type ParamName } from '@gsec/content';
import { COMMON_FIELDS, FORM_EDITORS, trimLayer, type Field, type FormLayer, type FormTask, type Issue } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useState } from 'react';
import { NoMatch } from '../app/states';
import { UI } from '../app/ui';
import { CheckBox } from '../tasks/editor/fields/basic';
import { PARAM_NAMES, ParamInput } from '../tasks/editor/fields/params';
import { OverrideNote, TextRows, filterTexts, type TextItem } from '../texts/TextRows';

export interface PaneProps {
  def: FormDef;
  layer: FormLayer;
  issues: Issue[];
  tasks: FormTask[];
  onLayer: (l: FormLayer) => void;
}

const codesFor = (tasks: readonly FormTask[], path: string) => tasks.filter((t) => t.overrides.includes(path)).map((t) => t.code);

export function TextsTab({ def, layer, issues, tasks, onLayer }: PaneProps) {
  const [find, setFind] = useState('');
  const [only, setOnly] = useState(false);
  const narrowed = only || find.trim() !== '';
  const groups = def.textGroups.map((g) => {
    const all = formTextKeys([g]).map((key): TextItem => ({ key, label: FORM_TEXTS[key][1], usual: FORM_TEXTS[key][0], overriddenBy: codesFor(tasks, `texts.${key}`) }));
    return { g, rows: filterTexts(all, layer.texts, find, only), edited: all.filter((x) => x.key in layer.texts).length };
  });
  return (
    <div className="editor__form">
      <div className="row-form">
        <label className="field">
          <span>Tìm chữ</span>
          <input type="search" value={find} onChange={(e) => setFind(e.target.value)} />
        </label>
        <CheckBox label="Chỉ chữ đã sửa" checked={only} onChange={setOnly} />
      </div>
      <p className="muted small">{UI.lead.formTexts}</p>
      {groups.every((x) => x.rows.length === 0) && (
        <NoMatch
          text="Không có chữ nào khớp."
          onClear={() => {
            setFind('');
            setOnly(false);
          }}
        />
      )}
      {groups.map(({ g, rows, edited }) =>
        rows.length === 0 ? null : (
          <details key={g} className="group" open={narrowed || undefined}>
            <summary>
              {TEXT_GROUPS[g]}
              {edited > 0 ? ` (${edited} đã sửa)` : ''}
            </summary>
            <TextRows items={rows} value={layer.texts} issues={issues} onChange={(texts) => onLayer({ ...layer, texts })} />
          </details>
        ),
      )}
    </div>
  );
}

/** Chữ của một giá trị mặc định. */
function plain(v: unknown): string {
  if (Array.isArray(v)) return v.join(', ');
  return v !== null && typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${k} ${String(x)}`).join(', ') : String(v);
}

export function ParamsTab({ def, layer, issues, tasks, onLayer }: PaneProps) {
  const usual = def.params as Record<string, unknown>;
  const put = (name: ParamName, v: unknown) => onLayer(trimLayer(def.id, { ...layer, params: { ...layer.params, [name]: v } }));
  return (
    <div className="editor__form">
      {(Object.keys(def.params) as ParamName[]).map((name) => {
        const edited = name in layer.params;
        // Tham số một ô: tiêu đề khung đã là tên, nhãn của ô chỉ để trình đọc màn hình.
        const one = name !== 'pass' && name !== 'q2Sec';
        return (
          <fieldset key={name} className={one ? 'group group--one' : 'group'}>
            <legend>
              {PARAM_NAMES[name]}
              {edited && <span className="tagline">Đã sửa</span>}
            </legend>
            <div className="group__row">
              <ParamInput name={name} value={layer.params[name] ?? usual[name]} onChange={(v) => put(name, v)} />
              {edited && (
                <Button surface="desktop" tier="sm" aria-label={`Về mặc định: ${PARAM_NAMES[name]}`} onClick={() => put(name, undefined)}>
                  Về mặc định
                </Button>
              )}
            </div>
            {edited && <small>Mặc định: {plain(usual[name])}</small>}
            {issues
              .filter((i) => i.path === `params.${name}`)
              .map((i) => (
                <p key={i.message} className="error small">
                  {i.message}
                </p>
              ))}
            <OverrideNote codes={codesFor(tasks, `params.${name}`)} />
          </fieldset>
        );
      })}
    </div>
  );
}

const KIND: Record<Field['kind'], string> = {
  text: 'chữ',
  number: 'số',
  flag: 'bật tắt',
  select: 'chọn một',
  pick: 'chọn trong danh sách của bài',
  modes: 'cách nhập',
  chips: 'nhiều giá trị',
  groups: 'nhóm từ khóa',
  hint: 'gợi ý 3 bậc',
  correction: 'lời sửa Anh, Việt',
  dict: 'bảng',
  audio: 'audio và script',
  sim: 'dữ liệu giả lập',
  orderRows: 'nhãn, câu và thứ tự đúng',
  blanks: 'chỗ trống và đáp án',
  list: 'danh sách',
};

function FieldList({ fields }: { fields: readonly Field[] }) {
  return (
    <ul className="values">
      {fields.map((f) => (
        <li key={`${f.kind}:${f.path}`}>
          {f.label} <span className="muted small">· {KIND[f.kind]}</span>
          {f.kind === 'list' && f.fields.length > 0 && <FieldList fields={f.fields} />}
        </li>
      ))}
    </ul>
  );
}

export function StructureTab({ id }: { id: FormId }) {
  return (
    <div className="editor__form">
      <p className="muted small">{UI.lead.formStructure}</p>
      <h3>Chung mọi bài</h3>
      <FieldList fields={COMMON_FIELDS} />
      <h3>Riêng dạng này</h3>
      <FieldList fields={FORM_EDITORS[id].fields} />
    </div>
  );
}

export function TasksTab({ tasks, onOpen }: { tasks: FormTask[]; onOpen: (id: string) => void }) {
  if (tasks.length === 0) return <p className="muted">Chưa có bài nào dùng dạng này.</p>;
  return (
    <table className="grid">
      <thead>
        <tr>
          <th>Task ID</th>
          <th>Tên bài</th>
          <th>Mục riêng</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {tasks.map((t) => (
          <tr key={t.id}>
            <td>
              <code>{t.code}</code>
            </td>
            <td>
              {t.title}
              {t.status !== 'published' && <span className="tagline tagline--warn">Nháp</span>}
            </td>
            <td>{t.overrides.length || ''}</td>
            <td className="actions">
              <Button surface="desktop" tier="sm" aria-label={`Soạn ${t.code}`} onClick={() => onOpen(t.id)}>
                Soạn
              </Button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
