// Mảnh khung chat (Bộ tiêu chuẩn A2): bong bóng Coach và học sinh, chip 34px.
import { Fragment, type ReactNode } from 'react';
import { Rich } from './Rich';

export function Avatar({ who }: { who: 'coach' | 'me' }) {
  return (
    <div className={`g-avatar g-avatar--${who}`} aria-hidden="true">
      {who === 'coach' ? 'C' : ''}
    </div>
  );
}

/**
 * Bong bóng: Coach bên trái, học sinh bên phải, avatar cùng cỡ. `text` hỗ trợ <b>.
 * `example` là nhãn của câu mẫu (nền vàng): câu của App, không giả làm lời học sinh.
 */
export function Bubble({ who, text, vi, example, children }: { who: 'coach' | 'me'; text?: string; vi?: string | undefined; example?: string | undefined; children?: ReactNode }) {
  return (
    <div className={`g-msg g-msg--${who}`}>
      {who === 'coach' && <Avatar who="coach" />}
      <div className={example ? 'g-bubble g-bubble--example' : `g-bubble g-bubble--${who}`}>
        {example && <span className="g-bubble__tag">{example}</span>}
        {text !== undefined && (
          <p>
            <Rich text={text} />
          </p>
        )}
        {vi && (
          <p className="g-vi" lang="vi">
            {vi}
          </p>
        )}
        {children}
      </div>
      {who === 'me' && <Avatar who="me" />}
    </div>
  );
}

export interface Chip {
  id: string;
  label: ReactNode;
  /** Tên đọc màn hình khi nhãn chỉ có icon. */
  aria?: string;
  /** Bắt đầu một hàng mới, để các chip đi cùng nhau không bị tách. */
  newRow?: boolean | undefined;
}

/**
 * Hàng chip trong chat: chọn một chip thì chip đó nổi lên, các chip khác mờ và khóa (A2).
 * `chosen` do nơi chứa giữ để dấu vết ở lại trong luồng chat.
 */
export function ChipRow({ chips, chosen, onPick }: { chips: Chip[]; chosen?: string | null; onPick: (id: string) => void }) {
  return (
    <div className="g-chips" role="group">
      {chips.map((c) => (
        <Fragment key={c.id}>
          {c.newRow && <span className="g-chips__break" aria-hidden="true" />}
          <button
            type="button"
            className={['g-chip', chosen === c.id ? 'g-chip--on' : ''].filter(Boolean).join(' ')}
            disabled={chosen !== undefined && chosen !== null}
            aria-label={c.aria}
            aria-pressed={chosen === c.id}
            onClick={() => onPick(c.id)}
          >
            {c.label}
          </button>
        </Fragment>
      ))}
    </div>
  );
}

/** Dòng thu gọn của card cũ ("✓ 60113 complete"). */
export function DoneLine({ text, done }: { text: string; done: boolean }) {
  return <p className={done ? 'g-doneline g-doneline--ok' : 'g-doneline'}>{text}</p>;
}
