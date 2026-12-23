// Menu mở từ một nút: việc ít dùng của một dòng ("⋯"), tài khoản đang đăng nhập, danh sách trang trên màn hẹp.
// Bàn phím: mũi tên lên xuống, Home, End, Esc; đóng xong tiêu điểm về nút mở.
import { Icons, buttonClass } from '@gsec/ui';
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface MenuItem {
  text: string;
  onSelect: () => void;
  danger?: boolean;
}

export function Menu({ label, items, info, tier = 'sm', className, children }: { label: string; items: MenuItem[]; /** Dòng chữ phía trên các mục. */ info?: ReactNode; tier?: 'main' | 'sm'; className?: string; /** Mặt nút; bỏ trống là "⋯". */ children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const buttons = () => [...(wrap.current?.querySelectorAll<HTMLButtonElement>('[role=menuitem]') ?? [])];

  useEffect(() => {
    if (!open) return undefined;
    wrap.current?.querySelector<HTMLButtonElement>('[role=menuitem]')?.focus();
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const close = () => {
    trigger.current?.focus();
    setOpen(false);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) return;
    const all = buttons();
    const at = all.indexOf(document.activeElement as HTMLButtonElement);
    const moves: Record<string, number> = { ArrowDown: (at + 1) % all.length, ArrowUp: (at - 1 + all.length) % all.length, Home: 0, End: all.length - 1 };
    const to = moves[e.key];
    if (to !== undefined) {
      e.preventDefault();
      all[to]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') close();
  };

  return (
    <div ref={wrap} className={className ? `menu ${className}` : 'menu'} onKeyDown={onKeyDown}>
      <button ref={trigger} type="button" className={buttonClass('desktop', tier)} aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {children ?? <Icons.More size={16} aria-hidden="true" />}
      </button>
      {open && (
        <div className="menu__pop">
          {info && <div className="menu__info small muted">{info}</div>}
          <div role="menu" aria-label={label}>
            {items.map((it) => (
              <button
                key={it.text}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={it.danger ? 'menu__item menu__item--danger' : 'menu__item'}
                onClick={() => {
                  // Trả tiêu điểm trước, để hộp mở từ menu biết chỗ quay về.
                  close();
                  it.onSelect();
                }}
              >
                {it.text}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
