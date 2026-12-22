// Header (Spec 4.1): avatar Coach, tên, dòng trạng thái, nút keypad góc phải. Menu ☰ để giai đoạn sau;
// GĐ1 tạm có nút đăng xuất cạnh keypad.
import { Avatar, Icons } from '@gsec/ui';
import { UI } from '../app/ui';

export function Header({ status, keypadLabel, onKeypad, onSignOut }: { status: string; keypadLabel: string; onKeypad: () => void; onSignOut: () => void }) {
  return (
    <header className="top">
      <Avatar who="coach" />
      <div className="meta">
        <h1>Coach</h1>
        <p role="status">{status}</p>
      </div>
      <button type="button" className="g-btn g-btn--phone-main g-btn--round" aria-label={keypadLabel} title={keypadLabel} onClick={onKeypad}>
        <Icons.Keypad size={20} aria-hidden="true" />
      </button>
      <button type="button" className="g-icon-plain" aria-label={UI.menu.logout} title={UI.menu.logout} onClick={onSignOut}>
        <Icons.LogOut size={18} aria-hidden="true" />
      </button>
    </header>
  );
}
