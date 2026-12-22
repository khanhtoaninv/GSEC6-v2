// Ô ghép: bảng từ → chữ, dữ liệu giả lập, dãy câu theo thứ tự đúng, đáp án theo chỗ trống.
import { PLACEHOLDER } from '@gsec/content';
import { Button, IconButton, Icons } from '@gsec/ui';
import { useState } from 'react';
import { CheckBox, HintBoxes, Labelled, TextBox } from './basic';
import { Chips, packChips } from './Chips';
import { strings, type Obj } from './env';

/** Nút lên, xuống, xóa của một dòng. `what` đọc cho trình đọc màn hình. */
export function RowButtons({ what, at, count, onMove, onRemove }: { what: string; at: number; count: number; onMove: (to: number) => void; onRemove: (() => void) | null }) {
  return (
    <span className="rowbtns">
      <IconButton surface="desktop" tier="sm" label={`Đưa ${what} lên`} disabled={at === 0} onClick={() => onMove(at - 1)}>
        <Icons.ArrowUp size={14} aria-hidden="true" />
      </IconButton>
      <IconButton surface="desktop" tier="sm" label={`Đưa ${what} xuống`} disabled={at === count - 1} onClick={() => onMove(at + 1)}>
        <Icons.ArrowDown size={14} aria-hidden="true" />
      </IconButton>
      <IconButton surface="desktop" tier="sm" label={`Xóa ${what}`} disabled={!onRemove} onClick={() => onRemove?.()}>
        <Icons.X size={14} aria-hidden="true" />
      </IconButton>
    </span>
  );
}

export function move<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x as T);
  return next;
}

/** Đổi tên một khóa mà giữ nguyên thứ tự các khóa. */
export const renameKey = (o: Obj, from: string, to: string): Obj => Object.fromEntries(Object.entries(o).map(([k, v]) => [k === from ? to : k, v]));

/** Ô sửa tên khóa: chỉ đổi khi rời ô, để không trùng tạm thời với khóa khác lúc đang gõ. */
function KeyBox({ label, value, taken, onRename }: { label: string; value: string; taken: readonly string[]; onRename: (to: string) => void }) {
  const [text, setText] = useState(value);
  const to = text.trim();
  const clash = to !== value && taken.includes(to);
  return (
    <Labelled label={label} help={clash ? `Đã có "${to}".` : undefined}>
      <input value={text} autoComplete="off" onChange={(e) => setText(e.target.value)} onBlur={() => (to && !clash && to !== value ? onRename(to) : setText(value))} />
    </Labelled>
  );
}

export function DictTable({ label, keyLabel, valueLabel, kind, value, onChange }: { label: string; keyLabel: string; valueLabel: string; kind: 'text' | 'chips'; value: unknown; onChange: (v: Obj) => void }) {
  const o = (value ?? {}) as Obj;
  const keys = Object.keys(o);
  const [draft, setDraft] = useState('');
  const fresh = draft.trim();
  const add = () => {
    if (!fresh || keys.includes(fresh)) return;
    onChange({ ...o, [fresh]: kind === 'chips' ? [] : PLACEHOLDER });
    setDraft('');
  };
  return (
    <fieldset className="group">
      <legend>{label}</legend>
      {keys.map((k) => (
        <div key={k} className="group__row">
          <KeyBox label={keyLabel} value={k} taken={keys} onRename={(to) => onChange(renameKey(o, k, to))} />
          {kind === 'chips' ? (
            <Chips label={`${valueLabel} · ${k}`} value={o[k]} onChange={(v) => onChange({ ...o, [k]: v ?? [] })} />
          ) : (
            <TextBox label={`${valueLabel} · ${k}`} value={o[k]} onChange={(v) => onChange({ ...o, [k]: v })} />
          )}
          <IconButton surface="desktop" tier="sm" label={`Xóa ${k}`} onClick={() => onChange(Object.fromEntries(Object.entries(o).filter(([x]) => x !== k)))}>
            <Icons.X size={14} aria-hidden="true" />
          </IconButton>
        </div>
      ))}
      <div className="group__row">
        <Labelled label={`${keyLabel} mới`}>
          <input value={draft} autoComplete="off" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        </Labelled>
        <Button surface="desktop" tier="main" disabled={!fresh || keys.includes(fresh)} onClick={add}>
          Thêm
        </Button>
      </div>
    </fieldset>
  );
}

/** Dữ liệu giả lập: tên → chữ hoặc danh sách. Giá trị kiểu khác chỉ hiện, giữ nguyên khi lưu. */
export function SimBox({ label, value, onChange }: { label: string; value: unknown; onChange: (v: Obj | undefined) => void }) {
  const o = (value ?? {}) as Obj;
  const keys = Object.keys(o);
  const put = (next: Obj) => onChange(Object.keys(next).length ? next : undefined);
  const drop = (k: string) => put(Object.fromEntries(Object.entries(o).filter(([x]) => x !== k)));
  return (
    <details className="group">
      <summary>
        {label}
        {keys.length ? ` (${keys.length})` : ''}
      </summary>
      <small>Chỉ dùng khi chạy Giả lập, học sinh không thấy.</small>
      {keys.map((k) => {
        const v = o[k];
        const set = (x: unknown) => (x === undefined ? drop(k) : put({ ...o, [k]: x }));
        if (Array.isArray(v) && v.every((x) => typeof x === 'string')) return <Chips key={k} label={k} value={v} optional onChange={set} />;
        if (typeof v === 'string') return <TextBox key={k} label={k} value={v} optional onChange={set} />;
        return (
          <p key={k} className="small">
            {k}: <code>{JSON.stringify(v)}</code>
          </p>
        );
      })}
      {!keys.includes('answers') && <Chips label="Câu trả lời mẫu" value={[]} optional onChange={(v) => v && put({ ...o, answers: v })} />}
    </details>
  );
}

interface OrderGroup {
  labels: string[];
  key: string[];
  sentences: Record<string, string>;
  fixedFirst?: boolean;
  placeHints?: string[][];
}

/** Nhãn chưa dùng: a, b, c… hoặc 1, 2, 3… theo kiểu nhãn đang có. */
export function nextLabel(labels: readonly string[]): string {
  const digits = labels.length > 0 && labels.every((l) => /^\d+$/.test(l));
  for (let i = 0; ; i++) {
    const l = digits ? String(i + 1) : i < 26 ? String.fromCharCode(97 + i) : `x${i}`;
    if (!labels.includes(l)) return l;
  }
}

/** Một dãy: mỗi dòng một câu, đứng đúng thứ tự. Đổi chỗ dòng là đổi đáp án; học sinh vẫn thấy nhãn theo thứ tự nhãn. */
export function OrderRows({ value, onChange }: { value: Obj; onChange: (v: Obj) => void }) {
  const g = value as unknown as OrderGroup;
  const put = (part: Partial<OrderGroup>) => {
    const next = { ...value, ...part };
    for (const k of ['fixedFirst', 'placeHints'] as const) if (next[k] === undefined) delete next[k];
    onChange(next);
  };
  const n = g.key.length;
  // Dữ liệu cũ có thể thiếu gợi ý cho vài vị trí: bù mảng rỗng để dòng nào cũng có phần của mình.
  const hints = g.placeHints && Array.from({ length: n }, (_, i) => g.placeHints?.[i] ?? []);
  const rename = (from: string, to: string) => {
    const swap = (list: string[]) => list.map((l) => (l === from ? to : l));
    put({ labels: swap(g.labels), key: swap(g.key), sentences: renameKey(g.sentences, from, to) as Record<string, string> });
  };
  const add = () => {
    const l = nextLabel(g.labels);
    put({ labels: [...g.labels, l], key: [...g.key, l], sentences: { ...g.sentences, [l]: PLACEHOLDER }, ...(hints ? { placeHints: [...hints, []] } : {}) });
  };
  const remove = (l: string, at: number) =>
    put({
      labels: g.labels.filter((x) => x !== l),
      key: g.key.filter((x) => x !== l),
      sentences: Object.fromEntries(Object.entries(g.sentences).filter(([k]) => k !== l)),
      ...(hints ? { placeHints: hints.filter((_, i) => i !== at) } : {}),
    });
  return (
    <fieldset className="group">
      <legend>Các câu theo thứ tự đúng</legend>
      {g.key.map((l, i) => (
        <div key={l} className="group__item">
          <div className="group__row">
            <span className="group__n">{i + 1}</span>
            <KeyBox label="Nhãn" value={l} taken={g.labels} onRename={(to) => rename(l, to)} />
            <TextBox label="Câu" value={g.sentences[l]} onChange={(v) => put({ sentences: { ...g.sentences, [l]: v ?? '' } })} />
            <RowButtons
              what={`câu ${l}`}
              at={i}
              count={n}
              onMove={(to) => put({ key: move(g.key, i, to), ...(hints ? { placeHints: move(hints, i, to) } : {}) })}
              onRemove={n > 2 ? () => remove(l, i) : null}
            />
          </div>
          {hints && !(g.fixedFirst && i === 0) && <HintBoxes label={`Gợi ý vị trí ${i + 1}`} value={hints[i]} onChange={(v) => put({ placeHints: hints.map((h, j) => (j === i ? (v ?? []) : h)) })} />}
        </div>
      ))}
      <div className="group__row">
        <Button surface="desktop" tier="sm" onClick={add}>
          + Câu
        </Button>
        <CheckBox label="Câu đầu cố định" checked={g.fixedFirst === true} onChange={(v) => put({ fixedFirst: v || undefined })} />
        <CheckBox label="Gợi ý riêng từng vị trí" checked={hints !== undefined} onChange={(v) => put({ placeHints: v ? g.key.map(() => []) : undefined })} />
      </div>
    </fieldset>
  );
}

const MAX_BLANKS = 4;

/** Mỗi chỗ trống một danh sách đáp án; số chỗ trống luôn khớp số danh sách. */
export function BlanksBox({ value, onChange }: { value: Obj; onChange: (v: Obj) => void }) {
  const accept = Array.isArray(value.accept) ? value.accept.map(strings) : [];
  const put = (next: string[][]) => onChange({ ...value, blanks: next.length, accept: next });
  return (
    <fieldset className="group">
      <legend>Đáp án chấp nhận theo chỗ trống</legend>
      {accept.map((list, i) => (
        <div key={i} className="group__row">
          <Chips label={`Chỗ ${i + 1}`} value={list} onChange={(v) => put(accept.map((x, j) => (j === i ? (packChips(v ?? []) ?? []) : x)))} />
          <IconButton surface="desktop" tier="sm" label={`Xóa chỗ ${i + 1}`} disabled={accept.length === 1} onClick={() => put(accept.filter((_, j) => j !== i))}>
            <Icons.X size={14} aria-hidden="true" />
          </IconButton>
        </div>
      ))}
      <Button surface="desktop" tier="sm" disabled={accept.length >= MAX_BLANKS} onClick={() => put([...accept, []])}>
        + Chỗ trống
      </Button>
    </fieldset>
  );
}
