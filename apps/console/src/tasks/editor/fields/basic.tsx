// Ô đơn: chữ, số, bật tắt, chọn một, cách nhập, gợi ý 3 bậc, lời sửa.
import { PLACEHOLDER } from '@gsec/content';
import type { Correction } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useEffect, useState, type ReactNode } from 'react';
import { shown, strings } from './env';

/** Nhãn, ô, chú thích. `label` bọc ô nên không cần id. */
export function Labelled({ label, help, wide, children }: { label: string; help?: string | undefined; wide?: boolean; children: ReactNode }) {
  return (
    <label className={wide ? 'field field--wide' : 'field'}>
      <span>{label}</span>
      {children}
      {help && <small>{help}</small>}
    </label>
  );
}

export interface TextProps {
  label: string;
  value: unknown;
  onChange: (v: string | undefined) => void;
  help?: string | undefined;
  long?: boolean | undefined;
  /** Để trống được: lưu chuỗi rỗng. */
  blank?: boolean | undefined;
  /** Để trống thì bỏ trường. */
  optional?: boolean | undefined;
}

export function TextBox({ label, value, onChange, help, long, blank, optional }: TextProps) {
  const put = (v: string) => onChange(v !== '' ? v : optional ? undefined : blank ? '' : PLACEHOLDER);
  const props = { value: shown(value), placeholder: optional || blank ? '' : 'Chưa nhập' };
  return (
    <Labelled label={label} help={help} wide>
      {long ? <textarea rows={2} {...props} onChange={(e) => put(e.target.value)} /> : <input {...props} autoComplete="off" onChange={(e) => put(e.target.value)} />}
    </Labelled>
  );
}

export function NumberBox({ label, value, onChange, min, max, step = 1, optional, help }: { label: string; value: unknown; onChange: (v: number | undefined) => void; min: number; max: number; step?: number | undefined; optional?: boolean | undefined; help?: string | undefined }) {
  const now = typeof value === 'number' ? String(value) : '';
  const [text, setText] = useState(now);
  useEffect(() => setText((t) => (t !== '' && Number(t) === Number(now) ? t : now)), [now]);
  return (
    <Labelled label={label} help={help}>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (e.target.value === '') {
            if (optional) onChange(undefined);
          } else onChange(Number(e.target.value));
        }}
        // Số bắt buộc mà bỏ trống thì hiện lại giá trị đang lưu.
        onBlur={() => setText(now)}
      />
    </Labelled>
  );
}

export function CheckBox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function SelectBox({ label, value, options, none, onChange, help }: { label: string; value: string; options: readonly (readonly [string, string])[]; none?: string | undefined; onChange: (v: string | undefined) => void; help?: string | undefined }) {
  const known = value === '' || options.some(([v]) => v === value);
  return (
    <Labelled label={label} help={help}>
      <select value={value} onChange={(e) => onChange(e.target.value || undefined)}>
        {(none !== undefined || value === '') && <option value="">{none ?? 'Chọn…'}</option>}
        {!known && <option value={value}>{value}</option>}
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </Labelled>
  );
}

const MODES = [
  ['speak,type', 'Nói và gõ'],
  ['speak', 'Chỉ nói'],
  ['type', 'Chỉ gõ'],
] as const;

export function ModesBox({ label, value, onChange, required }: { label: string; value: unknown; onChange: (v: string[] | undefined) => void; required?: boolean }) {
  return <SelectBox label={label} value={[...strings(value)].sort().join(',')} options={MODES} none={required ? undefined : 'Theo Task Form'} onChange={(v) => onChange(v?.split(','))} />;
}

const STEPS = ['Bậc 1 (tiếng Anh)', 'Bậc 2 (tiếng Anh, rõ hơn)', 'Bậc 3 (tiếng Việt)'];

export function HintBoxes({ label, value, onChange, help }: { label: string; value: unknown; onChange: (v: string[] | undefined) => void; help?: string | undefined }) {
  const h = strings(value);
  const put = (at: number, v: string) => {
    const next = STEPS.map((_, i) => (i === at ? v : (h[i] ?? '')));
    onChange(next.every((x) => x === '') ? undefined : next);
  };
  return (
    <fieldset className="group">
      <legend>{label}</legend>
      {help && <small>{help}</small>}
      {STEPS.map((step, i) => (
        <Labelled key={step} label={step} wide>
          <input value={shown(h[i])} autoComplete="off" onChange={(e) => put(i, e.target.value)} />
        </Labelled>
      ))}
    </fieldset>
  );
}

const STATUS: Record<Correction['status'], string> = { ai_draft: 'AI nháp, chưa duyệt', approved: 'Đã duyệt', edited: 'Đã sửa tay' };

/** Lời sửa: gõ vào là "Đã sửa tay"; lời AI nháp phải duyệt mới xuất bản được. */
export function CorrectionBoxes({ label, value, onChange }: { label: string; value: unknown; onChange: (v: Correction | undefined) => void }) {
  const c = value as Correction | undefined;
  const put = (part: Partial<Correction>) => {
    const next = { en: c?.en ?? '', vi: c?.vi ?? '', ...part, status: 'edited' as const };
    onChange(next.en === '' && next.vi === '' ? undefined : next);
  };
  return (
    <fieldset className="group">
      <legend>
        {label}
        {c && <span className={c.status === 'ai_draft' ? 'tagline tagline--warn' : 'tagline'}>{STATUS[c.status]}</span>}
      </legend>
      <Labelled label="Tiếng Anh (gợi ý bậc 2)" wide>
        <input value={shown(c?.en)} autoComplete="off" onChange={(e) => put({ en: e.target.value })} />
      </Labelled>
      <Labelled label="Tiếng Việt (gợi ý bậc 3)" wide>
        <input value={shown(c?.vi)} autoComplete="off" onChange={(e) => put({ vi: e.target.value })} />
      </Labelled>
      {c?.status === 'ai_draft' && (
        <Button surface="desktop" tier="sm" onClick={() => onChange({ ...c, status: 'approved' })}>
          Duyệt lời này
        </Button>
      )}
    </fieldset>
  );
}
