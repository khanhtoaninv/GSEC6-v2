// Chữ và tham số riêng của bài (lớp 3, Spec 13.1c): mặc định theo Task Form, bấm "Sửa riêng" mới có ô sửa.
import { TEXT_GROUPS, FORM_TEXTS, formDef, formTextKeys, type FormTextKey, type ParamName } from '@gsec/content';
import { setPath, type TaskDoc } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useState, type ReactNode } from 'react';
import { TextBox } from './fields/basic';
import { issuesAt, type Env, type Obj } from './fields/env';
import { PARAM_NAMES, ParamInput } from './fields/params';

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
    <div key={path} className="override" data-path={path}>
      {on ? input : (
        <p className="override__now">
          <span className="small muted">{label}</span>
          <br />
          {now}
        </p>
      )}
      <Button surface="desktop" tier="sm" aria-label={`${on ? 'Về theo Task Form' : 'Sửa riêng'}: ${label}`} onClick={toggle}>
        {on ? 'Về theo Task Form' : 'Sửa riêng'}
      </Button>
      {issuesAt(env, path).map((i, k) => (
        <p key={k} className="error small">
          {i.message}
        </p>
      ))}
    </div>
  );
  return (
    <details className="group" data-path="overrides">
      <summary>Chữ và tham số riêng của bài{count ? ` (${count} mục)` : ''}</summary>
      <h4>Tham số</h4>
      {(Object.keys(def.params) as ParamName[]).map((name) => {
        const on = name in params;
        return row(
          `overrides.params.${name}`,
          on,
          PARAM_NAMES[name],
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
