// Keypad (Spec 4.1; Bộ tiêu chuẩn A2): 5 ô số + bàn phím là chính, hàng chip Lesson là phụ.
import { Check, Delete, X } from 'lucide-react';

export interface LessonChip {
  code: string;
  /** Chữ trên chip (ví dụ "113"). */
  label: string;
  done: boolean;
  /** Bài khớp 3 số cuối đang gõ. */
  match?: boolean;
}

export interface KeypadProps {
  value: string;
  onChange: (value: string) => void;
  /** Tên bài khi mã hợp lệ (hiện trên nút Open). */
  title: string | null;
  canOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  chips: LessonChip[];
  onChip: (code: string) => void;
  labels: { open: string; close: string; delete: string; enter: string; lessons: string };
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;

export function Keypad({ value, onChange, title, canOpen, onOpen, onClose, chips, onChip, labels }: KeypadProps) {
  const press = (k: string) => {
    if (k === 'del') onChange(value.slice(0, -1));
    else if (value.length < 5) onChange(value + k);
  };
  return (
    <div className="g-keypad" role="dialog" aria-label={labels.enter}>
      <div className="g-keypad__top">
        <div className="g-keypad__boxes" aria-label={labels.enter} role="group">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={['g-keypad__box', i === value.length ? 'g-keypad__box--cur' : ''].filter(Boolean).join(' ')}>
              {value[i] ?? ''}
            </span>
          ))}
        </div>
        <button type="button" className="g-icon-plain" aria-label={labels.close} onClick={onClose}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <p className="g-keypad__title" aria-live="polite">
        {title ?? '\u00a0'}
      </p>
      <div className="g-keypad__keys">
        {KEYS.map((k, i) =>
          k === '' ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              type="button"
              className="g-btn g-btn--phone-main g-key"
              aria-label={k === 'del' ? labels.delete : k}
              onClick={() => press(k)}
            >
              {k === 'del' ? <Delete size={20} aria-hidden="true" /> : k}
            </button>
          ),
        )}
      </div>
      <button type="button" className="g-btn g-btn--phone-main g-btn--pri g-keypad__open" disabled={!canOpen} onClick={onOpen}>
        {labels.open}
      </button>
      {chips.length > 0 && (
        <>
          <hr className="g-divider" />
          <div className="g-lessonchips" role="group" aria-label={labels.lessons}>
            {chips.map((c) => (
              <button
                key={c.code}
                type="button"
                className={['g-lessonchip', c.match ? 'g-lessonchip--match' : ''].filter(Boolean).join(' ')}
                aria-label={`${c.code}${c.done ? ', done' : ''}`}
                onClick={() => onChip(c.code)}
              >
                {c.label}
                {c.done && <Check size={12} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
