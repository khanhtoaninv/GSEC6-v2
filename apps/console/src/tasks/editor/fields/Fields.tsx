// Dựng biểu mẫu từ khai báo ô của Task Form (packages/content, `forms/<dạng>/editor.ts`). Mỗi ô nhận giá trị và trả giá trị
// mới; chỗ nào không chạm tới thì giữ nguyên đối tượng cũ, nên mở rồi lưu không sửa cho JSON giống hệt.
import { PLACEHOLDER } from '@gsec/content';
import { getPath, setPath, type Field, type ListField } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { AudioBox } from './AudioBox';
import { CheckBox, CorrectionBoxes, HintBoxes, ModesBox, NumberBox, SelectBox, TextBox } from './basic';
import { Chips, PhraseGroups } from './Chips';
import { issuesAt, joinPath, shown, typed, type Env, type Obj } from './env';
import { BlanksBox, DictTable, OrderRows, RowButtons, SimBox, move } from './tables';

interface Props {
  owner: Obj;
  /** Đường dẫn của `owner` tính từ gốc Task, để tìm lỗi kiểm. */
  path: string;
  env: Env;
  onChange: (next: Obj) => void;
}

export function Fields({ fields, ...rest }: Props & { fields: readonly Field[] }) {
  return (
    <>
      {fields.map((f) => (
        <FieldView key={`${f.kind}:${f.path}`} field={f} {...rest} />
      ))}
    </>
  );
}

export function FieldView({ field, ...p }: Props & { field: Field }) {
  const at = joinPath(p.path, field.path);
  // Bảng để từng dòng tự hiện lỗi; ô ghép không có đường dẫn riêng nên lấy lỗi của các trường nó giữ.
  const own = 'covers' in field ? field.covers.flatMap((c) => issuesAt(p.env, joinPath(at, c))) : issuesAt(p.env, at, field.kind !== 'list');
  const paths = 'covers' in field ? field.covers.map((c) => joinPath(at, c)).join(' ') : at;
  return (
    <div className={own.length ? 'fieldrow fieldrow--bad' : 'fieldrow'} data-path={paths || undefined}>
      <Control field={field} {...p} />
      {own.map((i, k) => (
        <p key={k} className={i.level === 'error' ? 'error small' : 'warn small'}>
          {i.message}
        </p>
      ))}
    </div>
  );
}

function Control({ field: f, owner, path, env, onChange }: Props & { field: Field }) {
  const value = f.path ? getPath(owner, f.path) : owner;
  const set = (v: unknown) => onChange(setPath(owner, f.path, v));
  switch (f.kind) {
    case 'text':
      return <TextBox label={f.label} help={f.help} value={value} long={f.long} blank={f.blank} optional={f.optional} onChange={set} />;
    case 'number':
      return <NumberBox label={f.label} help={f.help} value={value} min={f.min} max={f.max} step={f.step} optional={f.optional} onChange={set} />;
    case 'flag':
      return <CheckBox label={f.label} checked={value === true} onChange={(v) => set(v || !f.optional ? v : undefined)} />;
    case 'select':
      return <SelectBox label={f.label} help={f.help} value={shown(value)} options={f.options} none={f.none} onChange={(v) => (v !== undefined || f.none !== undefined) && set(v)} />;
    case 'pick': {
      const options = [...new Set(typed(getPath(env.body, f.from)))].map((x) => [x, x] as const);
      return <SelectBox label={f.label} value={shown(value)} options={options} onChange={(v) => set(v ?? PLACEHOLDER)} />;
    }
    case 'modes':
      return <ModesBox label={f.label} value={value} onChange={set} />;
    case 'chips':
      return <Chips label={f.label} help={f.help} value={value} min={f.min} optional={f.optional} onChange={set} />;
    case 'groups':
      return <PhraseGroups label={f.label} value={value} onChange={set} />;
    case 'hint':
      return <HintBoxes label={f.label} help={f.help} value={value} onChange={set} />;
    case 'correction':
      return <CorrectionBoxes label={f.label} value={value} onChange={set} />;
    case 'dict':
      return <DictTable label={f.label} keyLabel={f.keyLabel} valueLabel={f.valueLabel} kind={f.value} value={value} onChange={set} />;
    case 'audio':
      return <AudioBox value={value} env={env} onChange={set} />;
    case 'sim':
      return <SimBox label={f.label} value={value} onChange={set} />;
    case 'orderRows':
      return <OrderRows value={owner} onChange={onChange} />;
    case 'blanks':
      return <BlanksBox value={owner} onChange={onChange} />;
    case 'list':
      return <ListBox field={f} owner={owner} path={path} env={env} onChange={onChange} />;
  }
}

/** Bảng dòng: thêm, xóa, đổi chỗ. Danh sách song song (`mirror`) đi theo từng dòng. */
function ListBox({ field: f, owner, path, env, onChange }: Props & { field: ListField & { path: string; label: string; help?: string } }) {
  const found = getPath(owner, f.path);
  const rows: unknown[] = Array.isArray(found) ? found : [];
  const lines = f.mirror && getPath(owner, f.mirror.path);
  // Số dòng lệch nhau thì bù hoặc cắt theo bảng chính ngay lần sửa đầu tiên.
  const beside = f.mirror ? rows.map((_, i) => (Array.isArray(lines) ? ((lines as unknown[])[i] ?? PLACEHOLDER) : PLACEHOLDER)) : null;
  const put = (next: unknown[], nextBeside: unknown[] | null) => {
    let o = setPath(owner, f.path, next.length === 0 && f.optional ? undefined : next);
    if (f.mirror && nextBeside) o = setPath(o, f.mirror.path, nextBeside);
    onChange(o);
  };
  const edit = (i: number, v: unknown) => put(rows.map((x, j) => (j === i ? v : x)), beside);
  const at = joinPath(path, f.path);
  return (
    <fieldset className="group group--list">
      <legend>
        {f.label} ({rows.length})
      </legend>
      {f.help && <small>{f.help}</small>}
      {rows.map((row, i) => {
        const what = `${f.item} ${i + 1}`;
        return (
          <div key={i} className="group__item" role="group" aria-label={what} data-path={joinPath(at, String(i))}>
            <div className="group__head">
              <b>{what}</b>
              <RowButtons
                what={what.toLowerCase()}
                at={i}
                count={rows.length}
                onMove={(to) => put(move(rows, i, to), beside && move(beside, i, to))}
                onRemove={rows.length > (f.min ?? 0) ? () => put(rows.filter((_, j) => j !== i), beside && beside.filter((_, j) => j !== i)) : null}
              />
            </div>
            {f.fields.length === 0 ? (
              <TextBox label={what} value={row} onChange={(v) => edit(i, v ?? PLACEHOLDER)} />
            ) : (
              <Fields fields={f.fields} owner={row as Obj} path={joinPath(at, String(i))} env={env} onChange={(v) => edit(i, v)} />
            )}
            {f.mirror && beside && (
              <div data-path={joinPath(joinPath(path, f.mirror.path), String(i))}>
                <TextBox label={f.mirror.label} value={beside[i]} onChange={(v) => put(rows, beside.map((x, j) => (j === i ? (v ?? PLACEHOLDER) : x)))} />
              </div>
            )}
          </div>
        );
      })}
      <Button surface="desktop" tier="sm" onClick={() => put([...rows, structuredClone(f.blank)], beside && [...beside, PLACEHOLDER])}>
        + {f.item}
      </Button>
    </fieldset>
  );
}
