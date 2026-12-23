// Nút dùng chung theo bậc (Spec 5.2).
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { Surface, Tier } from './tokens';

/**
 * Nút dùng chung (Spec 5.2). Chỉ có các bậc đã chốt:
 * điện thoại `main` 44 · `secondary` 32 · `record` 64; máy tính `main` 36 · `sm` 28.
 * Vai trò: `normal` (viền xám), `pri` (tím thương hiệu, một nút mỗi vùng), `soft` (nền hồng nhạt: nghe, mở keypad),
 * `ghost`, `danger` (chữ đỏ).
 */
export type Variant = 'normal' | 'pri' | 'soft' | 'ghost' | 'danger';

export type ButtonProps<S extends Surface> = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className'> & {
  surface: S;
  tier: Tier<S>;
  variant?: Variant;
  round?: boolean;
  children?: ReactNode;
};

export function buttonClass(surface: Surface, tier: string, variant: Variant = 'normal', round = false): string {
  const parts = ['g-btn', `g-btn--${surface}-${tier}`];
  if (variant !== 'normal') parts.push(`g-btn--${variant}`);
  if (round) parts.push('g-btn--round');
  return parts.join(' ');
}

export function Button<S extends Surface>({
  surface,
  tier,
  variant = 'normal',
  round = false,
  type = 'button',
  children,
  ...rest
}: ButtonProps<S>) {
  return (
    <button type={type} className={buttonClass(surface, tier as string, variant, round)} {...rest}>
      {children}
    </button>
  );
}

/** Nút chỉ có icon: bắt buộc `label` để đọc màn hình (Spec 15, `aria-label`). */
export function IconButton<S extends Surface>({
  label,
  children,
  ...rest
}: Omit<ButtonProps<S>, 'aria-label' | 'round'> & { label: string }) {
  return (
    <Button {...(rest as ButtonProps<S>)} round aria-label={label} title={label}>
      {children}
    </Button>
  );
}
