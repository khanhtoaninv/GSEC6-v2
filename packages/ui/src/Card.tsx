// Card và các mảnh dùng trong card (Bộ tiêu chuẩn A3): tiêu đề 40px, dòng trạng thái giữ chỗ, ô gợi ý.
import { useState, type HTMLAttributes, type ReactNode } from 'react';
import { Rich } from './Rich';

export type CardTone = 'default' | 'done';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  /** Bên phải tiêu đề: trạng thái, số thứ tự, nút icon. */
  aside?: ReactNode;
  tone?: CardTone;
  children?: ReactNode;
}

export function Card({ title, aside, tone = 'default', children, className, ...rest }: CardProps) {
  return (
    <section className={['g-card', tone === 'done' ? 'g-card--done' : '', className ?? ''].filter(Boolean).join(' ')} {...rest}>
      <header className="g-card__head">
        <h2 className="g-card__title">{title}</h2>
        {aside !== undefined && <div className="g-card__aside">{aside}</div>}
      </header>
      <div className="g-card__body">{children}</div>
    </section>
  );
}

export type StatusKind = 'ok' | 'no' | 'none';

/** Dòng trạng thái: luôn giữ chỗ một dòng để card không đổi chiều cao (Spec 4.2). */
export function StatusLine({ kind, text }: { kind: StatusKind; text?: string }) {
  return (
    <p className={`g-status g-status--${kind}`} role="status" aria-live="polite">
      {kind === 'none' || !text ? '\u00a0' : text}
    </p>
  );
}

/** Hướng dẫn: chữ xám, không khung. */
export function Guide({ text, vi }: { text: string; vi?: string | undefined }) {
  return (
    <div className="g-guide">
      <p>
        <Rich text={text} />
      </p>
      {vi && (
        <p className="g-vi" lang="vi">
          {vi}
        </p>
      )}
    </div>
  );
}

export interface HintBoxProps {
  hint: string;
  /** Số lần gợi ý, hiện bên phải căn đáy (ví dụ "1/3"). */
  count: string;
  /** Gợi ý tiếng Việt; có thì hiện nút "Tiếng Việt" (từ lần 2). */
  vi?: string | null;
  viLabel: string;
}

/** Ô gợi ý (A3): nền xám nhạt, số lần bên phải; "Tiếng Việt" gạch chân mở dòng tiếng Việt. */
export function HintBox({ hint, count, vi, viLabel }: HintBoxProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="g-hint">
      <div className="g-hint__text">
        <p>
          <Rich text={hint} />
        </p>
        {vi && (
          <>
            <button type="button" className="g-link" lang="vi" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {viLabel}
            </button>
            {open && (
              <p className="g-vi" lang="vi">
                {vi}
              </p>
            )}
          </>
        )}
      </div>
      <span className="g-hint__count">{count}</span>
    </div>
  );
}

/** Đường kẻ ngăn phần thông tin với phần làm bài. */
export function Divider() {
  return <hr className="g-divider" />;
}

/** Mục thu/phóng có tam giác (See details, Script). */
export function Disclosure({ label, children, defaultOpen = false }: { label: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="g-disclosure">
      <button type="button" className="g-disclosure__btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className={open ? 'g-tri g-tri--open' : 'g-tri'} aria-hidden="true" />
        {label}
      </button>
      {open && <div className="g-disclosure__body">{children}</div>}
    </div>
  );
}
