// Ô nhiều giá trị bằng thẻ chip (Spec 13.1b): Enter để thêm, chạm chip để sửa tại chỗ, × để bỏ.
import { PLACEHOLDER } from '@gsec/content';
import { Button, IconButton, Icons } from '@gsec/ui';
import { useState } from 'react';
import { strings, typed } from './env';

export interface ChipsProps {
  label: string;
  value: unknown;
  onChange: (v: string[] | undefined) => void;
  help?: string | undefined;
  /** Lược đồ đòi ít nhất ngần này mục: thiếu thì điền "…". */
  min?: number | undefined;
  optional?: boolean | undefined;
}

/** Danh sách để lưu từ các mục đã nhập. */
export function packChips(items: string[], min = 0, optional = false): string[] | undefined {
  if (items.length === 0 && optional) return undefined;
  return items.length >= min ? items : [...items, ...Array<string>(min - items.length).fill(PLACEHOLDER)];
}

export function Chips({ label, value, onChange, help, min, optional }: ChipsProps) {
  const items = typed(value);
  const [draft, setDraft] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [edit, setEdit] = useState('');
  const save = (next: string[]) => onChange(packChips(next, min, optional));
  const add = () => {
    // Dán nhiều dòng là thêm nhiều mục.
    const more = draft.split('\n').map((x) => x.trim()).filter(Boolean);
    setDraft('');
    if (more.length) save([...items, ...more]);
  };
  const finish = () => {
    const at = editing;
    setEditing(null);
    if (at === null || edit.trim() === items[at]) return;
    save(edit.trim() ? items.map((x, i) => (i === at ? edit.trim() : x)) : items.filter((_, i) => i !== at));
  };
  return (
    <div className="chips" role="group" aria-label={label}>
      <span className="chips__label">{label}</span>
      <div className="chips__row">
        {items.map((x, i) =>
          editing === i ? (
            <input
              key={i}
              className="chips__edit"
              value={edit}
              autoFocus
              aria-label={`Sửa "${x}"`}
              onChange={(e) => setEdit(e.target.value)}
              onBlur={finish}
              onKeyDown={(e) => {
                if (e.key === 'Enter') finish();
                if (e.key === 'Escape') setEditing(null);
              }}
            />
          ) : (
            <span key={i} className="chip">
              <button
                type="button"
                className="chip__text"
                title="Sửa"
                onClick={() => {
                  setEdit(x);
                  setEditing(i);
                }}
              >
                {x}
              </button>
              <button type="button" className="chip__x" aria-label={`Bỏ "${x}"`} onClick={() => save(items.filter((_, j) => j !== i))}>
                <Icons.X size={12} aria-hidden="true" />
              </button>
            </span>
          ),
        )}
        <input
          className="chips__add"
          value={draft}
          placeholder="Thêm rồi Enter"
          aria-label={`Thêm vào ${label}`}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={add}
          onPaste={(e) => {
            const text = e.clipboardData.getData('text');
            if (!text.includes('\n')) return;
            e.preventDefault();
            const more = text.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
            if (more.length) save([...items, ...more]);
          }}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            add();
          }}
        />
      </div>
      {help && <small>{help}</small>}
    </div>
  );
}

/** Nhiều nhóm cụm từ; nhóm không còn cụm nào giữ "…" tới khi nhập hoặc xóa nhóm. */
export function PhraseGroups({ label, value, onChange }: { label: string; value: unknown; onChange: (v: string[][]) => void }) {
  const groups = Array.isArray(value) ? value.map(strings) : [];
  return (
    <fieldset className="group">
      <legend>{label}</legend>
      {groups.map((g, i) => (
        <div key={i} className="group__row">
          <Chips label={`Nhóm ${i + 1} (có một cụm là đạt)`} value={g} min={1} onChange={(v) => onChange(groups.map((x, j) => (j === i ? (v ?? []) : x)))} />
          <IconButton surface="desktop" tier="sm" label={`Xóa nhóm ${i + 1} của ${label}`} onClick={() => onChange(groups.filter((_, j) => j !== i))}>
            <Icons.X size={14} aria-hidden="true" />
          </IconButton>
        </div>
      ))}
      <Button surface="desktop" tier="sm" onClick={() => onChange([...groups, [PLACEHOLDER]])}>
        + Nhóm từ khóa
      </Button>
    </fieldset>
  );
}
