// Mảnh khung chat (Bộ tiêu chuẩn A2): bong bóng Coach và học sinh, chip 34px.
import { Fragment, type ReactNode } from 'react';
import { Rich } from './Rich';

/**
 * Hình tự vẽ, ít nét và nét dày để còn rõ ở 32px: Coach tóc dài, đeo kính; học sinh tóc ngắn, đeo cặp.
 * `happy`: mắt cười, miệng mở (card kết thúc). Màu lấy từ token.
 */
export function Avatar({ who, mood = 'calm' }: { who: 'coach' | 'me'; mood?: 'calm' | 'happy' }) {
  const coach = who === 'coach';
  return (
    <div className={`g-avatar g-avatar--${who}`} aria-hidden="true">
      <svg viewBox="0 0 40 40" focusable="false">
        {coach ? <path className="g-avatar__hair" d="M7 20a13 13 0 0 1 26 0v13H7z" /> : <circle className="g-avatar__hair" cx="20" cy="16.5" r="11.5" />}
        <path className="g-avatar__shirt" d="M5 41c0-7 6-9.5 15-9.5S35 34 35 41z" />
        {!coach && <path className="g-avatar__strap" d="M11.5 32.5V41M28.5 32.5V41" />}
        <path className="g-avatar__skin" d="M16.5 27h7v5a3.5 3.5 0 0 1-7 0z" />
        <circle className="g-avatar__skin" cx="20" cy="20.5" r="9.8" />
        <path className="g-avatar__hair" d="M10 19C10 7.5 30 7.5 30 19c-4.8-.6-8.4-2.3-10.4-5.2C17.8 16.5 14.6 18.4 10 19z" />
        <circle className="g-avatar__cheek" cx="13.2" cy="25" r="1.7" />
        <circle className="g-avatar__cheek" cx="26.8" cy="25" r="1.7" />
        {coach && (
          <>
            <circle className="g-avatar__lens" cx="15.8" cy="21.3" r="3.3" />
            <circle className="g-avatar__lens" cx="24.2" cy="21.3" r="3.3" />
            <path className="g-avatar__line" d="M19.1 21.3h1.8" />
          </>
        )}
        {mood === 'happy' ? (
          <>
            <path className="g-avatar__line" d="M14.3 22c.8-1.5 2.2-1.5 3 0M22.7 22c.8-1.5 2.2-1.5 3 0" />
            <path className="g-avatar__mouth" d="M16.5 25.7h7c-.4 3.2-6.6 3.2-7 0z" />
          </>
        ) : (
          <>
            <circle className="g-avatar__eye" cx="15.8" cy="21.4" r="1.4" />
            <circle className="g-avatar__eye" cx="24.2" cy="21.4" r="1.4" />
            <path className="g-avatar__line" d="M17.2 26.3c1.5 1.3 4.1 1.3 5.6 0" />
          </>
        )}
      </svg>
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
