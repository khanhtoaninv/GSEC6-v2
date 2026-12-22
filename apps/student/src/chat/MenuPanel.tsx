// Menu ☰ (Spec 10.4a mục 7): Lớp học, Báo lỗi, Đăng xuất.
import { Icons } from '@gsec/ui';
import { useEffect, useRef } from 'react';
import { version } from '../../package.json';
import { UI, fill } from '../app/ui';

export interface MenuPanelProps {
  invites: number;
  onClasses: () => void;
  onProblem: () => void;
  onSignOut: () => void;
  onClose: () => void;
}

export function MenuPanel({ invites, onClasses, onProblem, onSignOut, onClose }: MenuPanelProps) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="menu">
      <div className="menu__back" onClick={onClose} aria-hidden="true" />
      <nav className="menu__box" lang="vi" aria-label={UI.menu.title}>
        <button ref={first} type="button" className="menu__item" onClick={onClasses}>
          <span>{UI.menu.classes}</span>
          {invites > 0 && <span className="menu__count">{invites}</span>}
        </button>
        <button type="button" className="menu__item" onClick={onProblem}>
          <span>{UI.menu.problem}</span>
        </button>
        <button type="button" className="menu__item" onClick={onSignOut}>
          <Icons.LogOut size={18} aria-hidden="true" />
          <span>{UI.menu.logout}</span>
        </button>
        <p className="menu__version">{fill(UI.menu.version, { v: version })}</p>
      </nav>
    </div>
  );
}
