// Hộp tạo tài khoản: vai trò, tên đăng nhập, họ tên; học sinh thêm SĐT và đồng ý của phụ huynh. Mật khẩu tạm do trang cha sinh.
import { Button } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import { Modal } from '../app/Modal';
import type { Profile, Role } from '../app/apiClient';
import { UI } from '../app/ui';
import { NO_EXTRA, ProfileFields, phoneOk, type Extra } from './ProfileFields';

export type NewAccount = { role: Role; username: string } & Partial<Profile>;
export const ROLES: readonly Role[] = ['student', 'teacher', 'admin'];

/** `onCreate` trả câu báo lỗi, hoặc null khi đã tạo (trang cha tự đóng hộp). */
export function CreateAccount({ onCreate, onClose }: { onCreate: (a: NewAccount) => Promise<string | null>; onClose: () => void }) {
  const [role, setRole] = useState<Role>('student');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [extra, setExtra] = useState<Extra>(NO_EXTRA);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const student = role === 'student';
  const phone = extra.phone.trim();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    // Chưa có số thì ô đồng ý Zalo không hiện, nên không gửi lựa chọn còn sót lại.
    const more = student ? { ...(phone ? { parentPhone: phone } : {}), zaloConsent: extra.zalo && phone !== '', recordingConsent: extra.recording } : {};
    const failed = await onCreate({ role, username: username.trim(), ...(role !== 'admin' && fullName.trim() ? { fullName: fullName.trim() } : {}), ...more });
    if (failed === null) return;
    setError(failed);
    setBusy(false);
  };

  return (
    <Modal title="Tạo tài khoản" onClose={onClose}>
      <form className="form" aria-label="Tạo tài khoản" onSubmit={(e) => void submit(e)}>
        <label className="field">
          <span>Vai trò</span>
          <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {UI.role[r]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Tên đăng nhập</span>
          <input data-first value={username} maxLength={40} autoComplete="off" aria-describedby="new-username-help" onChange={(e) => setUsername(e.target.value)} />
        </label>
        <small id="new-username-help" className="muted">
          3–40 ký tự: chữ không dấu, số, chấm, gạch dưới, gạch ngang.
        </small>
        {role !== 'admin' && (
          <label className="field">
            <span>{student ? 'Họ tên học sinh' : 'Họ tên giáo viên'}</span>
            <input value={fullName} maxLength={80} autoComplete="off" onChange={(e) => setFullName(e.target.value)} />
          </label>
        )}
        {student && <ProfileFields value={extra} onChange={setExtra} />}
        {error && (
          <p className="error small" role="alert">
            {error}
          </p>
        )}
        <div className="modal__foot">
          <Button surface="desktop" tier="main" onClick={onClose}>
            Đóng
          </Button>
          <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || username.trim().length < 3 || (student && phone !== '' && !phoneOk(phone))}>
            Tạo với mật khẩu tạm
          </Button>
        </div>
      </form>
    </Modal>
  );
}
