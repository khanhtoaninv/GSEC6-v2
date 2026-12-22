// Chữ và tham số riêng của bài (lớp 3, Spec 13.1c): mặc định theo Task Form, bấm "Ghi đè" mới có ô sửa.
import { TEXT_GROUPS, FORM_TEXTS, formDef, formTextKeys, type FormTextKey, type ParamName } from '@gsec/content';
import { setPath, type TaskDoc } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useState, type ReactNode } from 'react';
import { ModesBox, NumberBox, SelectBox, TextBox } from './fields/basic';
import { issuesAt, type Env, type Obj } from './fields/env';

const PARAM: Record<ParamName, string> = {
  stepMs: 'Thời gian chuyển card (ms)',
  nudgeMs: 'Thời gian hiện lời nhắc (ms)',
  viFromTry: 'Lần thử bắt đầu có nút Tiếng Việt',
  display: 'Hình thức',
  modes: 'Cách nhập được phép',
  defaultMode: 'Cách nhập mở sẵn',
  pass: 'Điểm đạt theo tên đơn vị',
  q2Sec: 'Thời lượng câu hỏi thêm (giây)',
  minWords: 'Số từ tối thiểu mỗi câu',
};
const RANGE: Partial<Record<ParamName, [number, number]>> = { stepMs: [200, 3000], nudgeMs: [500, 10_000], viFromTry: [1, 3], minWords: [1, 20] };

function ParamInput({ name, value, onChange }: { name: ParamName; value: unknown; onChange: (v: unknown) => void }) {
  const label = PARAM[name];
  if (name === 'display') return <SelectBox label={label} value={String(value)} options={[['table', 'Bảng'], ['box', 'Hộp']]} onChange={(v) => v && onChange(v)} />;
  if (name === 'defaultMode') return <SelectBox label={label} value={String(value)} options={[['speak', 'Nói'], ['type', 'Gõ']]} onChange={(v) => v && onChange(v)} />;
  if (name === 'modes') return <ModesBox label={label} value={value} required onChange={(v) => v && onChange(v)} />;
  if (name === 'pass') {
    const pass = value as Record<string, number>;
    return Object.keys(pass).map((k) => <NumberBox key={k} label={`${label} · ${k}`} value={pass[k]} min={0} max={100} onChange={(v) => onChange({ ...pass, [k]: v })} />);
  }
  if (name === 'q2Sec') {
    const [from, to] = value as [number, number];
    return (
      <>
        <NumberBox label={`${label} · từ`} value={from} min={1} max={60} onChange={(v) => onChange([v, to])} />
        <NumberBox label={`${label} · đến`} value={to} min={1} max={60} onChange={(v) => onChange([from, v])} />
      </>
    );
  }
  const [min, max] = RANGE[name] ?? [0, 10_000];
  return <NumberBox label={label} value={value} min={min} max={max} onChange={onChange} />;
}

/** Ghi hoặc bỏ một mục; bỏ mục cuối cùng thì bỏ luôn `overrides`. Khóa chữ có dấu chấm nên không dùng đường dẫn được. */
export function setOverride(doc: TaskDoc, part: 'texts' | 'params', key: string, value: unknown): TaskDoc {
  const next: Obj = { ...doc.overrides?.[part] };
  if (value === undefined) delete next[key];
  else next[key] = value;
  return setPath(doc, `overrides.${part}`, Object.keys(next).length ? next : undefined);
}

export function Overrides({ doc, base, env, onDoc }: { doc: TaskDoc; base: { texts: Record<string, string>; params: Record<string, unknown> }; env: Env; onDoc: (d: TaskDoc) => void }) {
  const [find, setFind] = useState('');
  const def = formDef(doc.form);
  const texts = doc.overrides?.texts ?? {};
  const params = (doc.overrides?.params ?? {}) as Obj;
  const count = Object.keys(texts).length + Object.keys(params).length;
  const q = find.trim().toLowerCase();
  const hit = (k: FormTextKey) => !q || `${k} ${base.texts[k] ?? ''} ${FORM_TEXTS[k][1]}`.toLowerCase().includes(q);
  const row = (path: string, on: boolean, label: string, now: string, input: ReactNode, toggle: () => void) => (
    <div key={path} className="override">
      {on ? input : (
        <p className="override__now">
          <span className="small muted">{label}</span>
          <br />
          {now}
        </p>
      )}
      <Button surface="desktop" tier="sm" aria-label={`${on ? 'Về theo Task Form' : 'Ghi đè'}: ${label}`} onClick={toggle}>
        {on ? 'Về theo Task Form' : 'Ghi đè'}
      </Button>
      {issuesAt(env, path).map((i, k) => (
        <p key={k} className="error small">
          {i.message}
        </p>
      ))}
    </div>
  );
  return (
    <details className="group">
      <summary>Chữ và tham số riêng của bài{count ? ` (${count} mục ghi đè)` : ''}</summary>
      <h4>Tham số</h4>
      {(Object.keys(def.params) as ParamName[]).map((name) => {
        const on = name in params;
        return row(
          `overrides.params.${name}`,
          on,
          PARAM[name],
          JSON.stringify(base.params[name]),
          <ParamInput name={name} value={params[name]} onChange={(v) => onDoc(setOverride(doc, 'params', name, v))} />,
          () => onDoc(setOverride(doc, 'params', name, on ? undefined : structuredClone(base.params[name]))),
        );
      })}
      <h4>Chữ học sinh thấy</h4>
      <label className="field">
        <span>Tìm chữ</span>
        <input value={find} type="search" onChange={(e) => setFind(e.target.value)} />
      </label>
      {def.textGroups.map((g) => {
        const keys = formTextKeys([g]).filter(hit);
        return keys.length ? (
          <details key={g} open={q !== '' || undefined}>
            <summary>{TEXT_GROUPS[g]}</summary>
            {keys.map((k) => {
              const on = k in texts;
              return row(
                `overrides.texts.${k}`,
                on,
                FORM_TEXTS[k][1],
                base.texts[k] ?? '',
                <TextBox label={FORM_TEXTS[k][1]} value={texts[k]} blank help={`Theo Task Form: ${base.texts[k] ?? ''}`} onChange={(v) => onDoc(setOverride(doc, 'texts', k, v ?? ''))} />,
                () => onDoc(setOverride(doc, 'texts', k, on ? undefined : (base.texts[k] ?? ''))),
              );
            })}
          </details>
        ) : null;
      })}
    </details>
  );
}
