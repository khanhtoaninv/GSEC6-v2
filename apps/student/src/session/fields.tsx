// Ô nhập của màn đăng nhập và đổi mật khẩu: cao 44px, chữ 16px (iOS không tự phóng to).
import { Icons } from '@gsec/ui';
import { useId, useState } from 'react';
import type { ApiError } from '../app/apiClient';
import { UI } from '../app/ui';

/** Số phút phải đợi khi bị khóa vì thử sai nhiều lần. */
export const waitMinutes = (e: ApiError) => Math.max(1, Math.ceil(Number(e.body.retryAfterMs ?? 0) / 60_000));

export function Field({
  label,
  value,
  onChange,
  type = 'text',
  autoComplete,
  invalid = false,
  autoFocus = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: 'text' | 'password';
  autoComplete: string;
  invalid?: boolean;
  autoFocus?: boolean;
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPw = type === 'password';
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field__box">
        <input
          id={id}
          className="field__input"
          type={isPw && !show ? 'password' : 'text'}
          value={value}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          aria-invalid={invalid || undefined}
          maxLength={200}
          onChange={(e) => onChange(e.target.value)}
        />
        {isPw && (
          <button type="button" className="field__eye" aria-label={show ? UI.login.hide : UI.login.show} aria-pressed={show} onClick={() => setShow((s) => !s)}>
            {show ? <Icons.EyeOff size={18} aria-hidden="true" /> : <Icons.Eye size={18} aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}

/** Dòng báo lỗi của form: giữ chỗ sẵn để màn không nhảy (Spec 4.2). */
export function FormError({ text, vi }: { text: string | null; vi?: string | null }) {
  return (
    <div className="form-error" role="alert" aria-live="assertive">
      {text && <p>{text}</p>}
      {text && vi && (
        <p className="g-vi" lang="vi">
          {vi}
        </p>
      )}
    </div>
  );
}
