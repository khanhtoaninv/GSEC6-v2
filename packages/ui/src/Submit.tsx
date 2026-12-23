// Nút Submit có nhắc "chưa điền đủ" (Spec 5.3): nút đổi nền cam, chữ ngắn trong 2,6 giây rồi trở lại.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { TIMING } from './tokens';

/** Giữ chữ nhắc trong `ms`; gọi `nudge(chữ)` để hiện lại từ đầu. */
export function useNudge(ms: number = TIMING.nudgeMs): { text: string | null; nudge: (text: string) => void; clear: () => void } {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setText(null);
  }, []);
  const nudge = useCallback(
    (t: string) => {
      if (timer.current) clearTimeout(timer.current);
      setText(t);
      timer.current = setTimeout(() => {
        timer.current = null;
        setText(null);
      }, ms);
    },
    [ms],
  );
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return { text, nudge, clear };
}

/** Nút chính 44px của card làm bài; khi có `nudge` thì hiện chữ nhắc trên chính nút. `children` đứng bên trái nút, ví dụ dòng báo lỗi. */
export function SubmitButton({
  label,
  nudge,
  busy = false,
  disabled = false,
  onClick,
  children,
}: {
  label: string;
  nudge: string | null;
  busy?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="g-actions">
      {children}
      <button
        type="button"
        className={['g-btn', 'g-btn--phone-main', 'g-btn--pri', 'g-submit', nudge ? 'g-submit--nudge' : ''].filter(Boolean).join(' ')}
        aria-busy={busy}
        disabled={busy || disabled}
        onClick={onClick}
      >
        <span aria-live="polite">{nudge ?? label}</span>
      </button>
    </div>
  );
}
