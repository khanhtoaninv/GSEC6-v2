// Ô đáp án và dải kết quả (Bộ tiêu chuẩn A3, A7, D1): ô 44px, khóa dần lựa chọn sai.
import type { ReactNode } from 'react';
import { Check, X } from 'lucide-react';

export type Mark = 'ok' | 'fixed' | 'late' | 'kept' | 'err' | 'current' | 'pending' | 'filled' | 'missing' | 'done' | 'given' | 'none';

export interface StripCell {
  n: number;
  text?: string | null;
  mark: Mark;
  /** Ô đang được xem lại (khuôn Từng đơn vị). */
  pressed?: boolean;
  /** Ô không bấm được trong dải bấm được (câu chưa tới lượt, câu cố định). */
  locked?: boolean;
}

function markIcon(mark: Mark): ReactNode {
  if (mark === 'ok' || mark === 'fixed' || mark === 'late' || mark === 'done') return <Check size={14} aria-hidden="true" />;
  if (mark === 'err') return <X size={14} aria-hidden="true" />;
  if (mark === 'kept') return <span aria-hidden="true">•</span>;
  return null;
}

const MARK_LABEL: Record<Mark, string> = {
  ok: 'correct',
  fixed: 'correct after a hint',
  late: 'correct after many tries',
  kept: 'kept',
  err: 'not yet',
  current: 'now',
  pending: 'not done yet',
  filled: 'answered',
  missing: 'not answered',
  done: 'done',
  given: 'given in your book',
  none: '',
};

/** Dải kết quả: mỗi ô một câu (số nhỏ + chữ + dấu). Ô bấm được khi có `onPick`. */
export function ResultStrip({
  cells,
  columns,
  onPick,
  small = false,
}: {
  cells: StripCell[];
  columns: number;
  onPick?: (index: number) => void;
  small?: boolean;
}) {
  return (
    <div className={small ? 'g-strip g-strip--small' : 'g-strip'} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {cells.map((c, i) => {
        const label = `${c.n}${c.text ? ` ${c.text}` : ''}${MARK_LABEL[c.mark] ? `, ${MARK_LABEL[c.mark]}` : ''}`;
        const inner = (
          <>
            <span className="g-cell__n">{c.n}</span>{' '}
            {c.text && <span className="g-cell__text">{c.text}</span>}
            {markIcon(c.mark)}
          </>
        );
        return onPick ? (
          <button key={i} type="button" disabled={c.locked} className={`g-cell g-cell--${c.mark}`} aria-label={label} aria-pressed={c.pressed} aria-current={c.mark === 'current' || undefined} onClick={() => onPick(i)}>
            {inner}
          </button>
        ) : (
          <div key={i} className={`g-cell g-cell--${c.mark}`} aria-label={label} role="img">
            {inner}
          </div>
        );
      })}
    </div>
  );
}

export interface OptionCell {
  value: string;
  label: string;
  /** Chữ nhỏ dưới nhãn, ví dụ "×2" còn lại hoặc chú thích. */
  sub?: string | undefined;
  selected?: boolean;
  locked?: boolean;
  /** Đang dùng ở chỗ khác: nền xám nhưng vẫn bấm được để chuyển chỗ (Chọn ngân hàng, Sắp xếp). */
  used?: boolean;
  /** Đánh dấu đúng (ô đã xong ở bước sửa). */
  ok?: boolean;
}

/** Lưới ô lựa chọn 44px. Ô khóa xám, gạch ngang, không bấm được. */
export function OptionGrid({
  options,
  columns,
  onPick,
  label,
}: {
  options: OptionCell[];
  columns: number;
  onPick: (value: string) => void;
  label: string;
}) {
  return (
    <div className="g-options" role="group" aria-label={label} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={['g-option', o.selected ? 'g-option--on' : '', o.used ? 'g-option--used' : '', o.locked ? 'g-option--locked' : '', o.ok ? 'g-option--ok' : ''].filter(Boolean).join(' ')}
          disabled={o.locked}
          aria-pressed={o.selected ?? false}
          onClick={() => onPick(o.value)}
        >
          <span className="g-option__label">{o.label}</span>
          {o.ok && <Check size={14} aria-hidden="true" />}
          {o.sub && <span className="g-option__sub">{o.sub}</span>}
        </button>
      ))}
    </div>
  );
}

export type RowState = 'open' | 'active' | 'done' | 'waiting';

export interface MatrixRow {
  n: number;
  value: string | null;
  state: RowState;
  /** Nhãn đã khóa (đã chọn sai). */
  locked?: string[];
  /** Hàng đã xong: đáp án được đánh ✓. */
  okValue?: string | null;
  /** Viền cam khi còn trống lúc nhắc. */
  missing?: boolean;
}

/** Bảng ma trận (D1): cột đầu là số câu, các cột là nhãn; ô tròn chấm tím, ô cao 44px. */
export function MatrixTable({
  labels,
  labelSub,
  rows,
  onPick,
  caption,
}: {
  labels: string[];
  labelSub?: string[] | undefined;
  rows: MatrixRow[];
  onPick: (row: number, label: string) => void;
  caption: string;
}) {
  return (
    <table className="g-matrix">
      <caption className="g-sr">{caption}</caption>
      <thead>
        <tr>
          <th scope="col" className="g-matrix__n">
            #
          </th>
          {labels.map((l, i) => (
            <th scope="col" key={l}>
              {l}
              {labelSub?.[i] && <span className="g-matrix__sub">{labelSub[i]}</span>}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, ri) => (
          <tr key={r.n} className={`g-matrix__row--${r.state}${r.missing ? ' g-matrix__row--missing' : ''}`}>
            <th scope="row" className="g-matrix__n">
              {r.n}
            </th>
            {labels.map((l) => {
              const locked = r.state === 'done' || r.state === 'waiting' || (r.locked?.includes(l) ?? false);
              const on = r.value === l;
              const ok = r.state === 'done' && r.okValue === l;
              return (
                <td key={l}>
                  <button
                    type="button"
                    className={['g-dot', on ? 'g-dot--on' : '', ok ? 'g-dot--ok' : '', r.locked?.includes(l) ? 'g-dot--locked' : ''].filter(Boolean).join(' ')}
                    aria-label={`${r.n} ${l}`}
                    aria-pressed={on}
                    disabled={locked}
                    onClick={() => onPick(ri, l)}
                  >
                    {ok ? (
                      <Check size={16} aria-hidden="true" />
                    ) : r.locked?.includes(l) ? (
                      <X size={16} aria-hidden="true" />
                    ) : (
                      <span className="g-dot__in" aria-hidden="true" />
                    )}
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
