// Header (Spec 4.1): avatar Coach, tên, dòng trạng thái (đang làm bài thì là Unit, Lesson, mã và tên bài), nút keypad và nút ☰ cùng cỡ 44px ở góc phải.
import { parseTaskCode } from '@gsec/codes';
import { Avatar, Icons } from '@gsec/ui';
import type { Ref } from 'react';
import { UI, fill } from '../app/ui';

export interface HeaderProps {
  status: string;
  /** Bài đang làm; không có thì hiện `status`. */
  task: { code: string; title: string } | null;
  keypadLabel: string;
  onKeypad: () => void;
  menuOpen: boolean;
  /** Có lời mời vào lớp đang chờ: nút ☰ hiện chấm báo (Spec 10.4a mục 7). */
  invited: boolean;
  onMenu: () => void;
  /** Trả tiêu điểm về nút ☰ khi đóng menu hoặc màn Lớp học. */
  menuRef: Ref<HTMLButtonElement>;
}

export function Header({ status, task, keypadLabel, onKeypad, menuOpen, invited, onMenu, menuRef }: HeaderProps) {
  const at = task && parseTaskCode(task.code);
  const menuLabel = invited ? UI.menu.withInvite : UI.menu.title;
  return (
    <header className="top">
      <Avatar who="coach" />
      <div className="meta">
        <div className="meta__line">
          <h1>Coach</h1>
          {at && <span className="meta__place">{fill(UI.place, { unit: at.unit, lesson: at.lesson })}</span>}
        </div>
        {/* Không đặt role="status": khung chat đã đọc mã và tên bài lúc mở. */}
        <p className={task ? 'meta__task' : undefined}>{task ? `${task.code} · ${task.title}` : status}</p>
      </div>
      <button type="button" className="g-btn g-btn--phone-main g-btn--soft g-btn--round" aria-label={keypadLabel} title={keypadLabel} onClick={onKeypad}>
        <Icons.Keypad size={20} aria-hidden="true" />
      </button>
      <button ref={menuRef} type="button" className="g-btn g-btn--phone-main g-btn--round top__menu" aria-label={menuLabel} title={UI.menu.title} aria-expanded={menuOpen} onClick={onMenu}>
        <Icons.Menu size={20} aria-hidden="true" />
        {invited && <span className="top__dot" aria-hidden="true" />}
      </button>
    </header>
  );
}
