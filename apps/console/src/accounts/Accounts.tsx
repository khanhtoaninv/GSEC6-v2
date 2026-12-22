// Tài khoản (Spec 2.2 U2, 13.1): tạo học sinh/giáo viên/Admin với mật khẩu tạm, đặt lại, khóa/mở. Mọi thao tác ghi audit_log ở API.
import { Button } from '@gsec/ui';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Account, Api, Role } from '../app/apiClient';
import { errorText, tempPassword } from '../app/ui';

const ROLE: Record<Role, string> = { student: 'Học sinh', teacher: 'Giáo viên', admin: 'Admin' };

export function Accounts({ api, meId }: { api: Api; meId: string }) {
  const [rows, setRows] = useState<Account[] | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [role, setRole] = useState<Role>('student');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api
      .accounts()
      .then((r) => setRows(r.accounts))
      .catch((e: unknown) => setMsg({ kind: 'err', text: errorText(e) }));
  }, [api]);
  useEffect(load, [load]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const pw = tempPassword(role === 'student' ? 10 : 16);
    try {
      await api.createAccount({ role, username: username.trim(), tempPassword: pw, ...(role === 'student' && fullName.trim() ? { fullName: fullName.trim() } : {}) });
      setMsg({ kind: 'ok', text: `Đã tạo "${username.trim().toLowerCase()}". Mật khẩu tạm (chỉ hiện một lần, gửi riêng cho người dùng): ${pw}` });
      setUsername('');
      setFullName('');
      load();
    } catch (x) {
      setMsg({ kind: 'err', text: errorText(x) });
    } finally {
      setBusy(false);
    }
  };

  const reset = async (a: Account) => {
    if (!window.confirm(`Đặt lại mật khẩu của "${a.username}"? Người dùng bị đăng xuất khỏi mọi thiết bị.`)) return;
    const pw = tempPassword(a.role === 'student' ? 10 : 16);
    try {
      await api.resetPassword(a.id, pw);
      setMsg({ kind: 'ok', text: `Mật khẩu tạm mới của "${a.username}" (chỉ hiện một lần): ${pw}` });
      load();
    } catch (x) {
      setMsg({ kind: 'err', text: errorText(x) });
    }
  };

  const toggle = async (a: Account) => {
    const next = a.status === 'active' ? 'disabled' : 'active';
    if (next === 'disabled' && !window.confirm(`Khóa tài khoản "${a.username}"? Người dùng bị đăng xuất và không đăng nhập được cho tới khi mở lại.`)) return;
    try {
      await api.setStatus(a.id, next);
      setMsg({ kind: 'ok', text: `Đã ${next === 'disabled' ? 'khóa' : 'mở'} "${a.username}".` });
      load();
    } catch (x) {
      setMsg({ kind: 'err', text: errorText(x) });
    }
  };

  return (
    <section>
      <h2>Tạo tài khoản</h2>
      <form className="row-form" onSubmit={(e) => void create(e)}>
        <label className="field">
          <span>Vai trò</span>
          <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {(Object.keys(ROLE) as Role[]).map((r) => (
              <option key={r} value={r}>
                {ROLE[r]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Tên đăng nhập</span>
          <input value={username} maxLength={40} autoComplete="off" onChange={(e) => setUsername(e.target.value)} />
        </label>
        {role === 'student' && (
          <label className="field">
            <span>Họ tên học sinh</span>
            <input value={fullName} maxLength={80} autoComplete="off" onChange={(e) => setFullName(e.target.value)} />
          </label>
        )}
        <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || username.trim().length < 3}>
          Tạo với mật khẩu tạm
        </Button>
      </form>
      <p className="muted small">Tên đăng nhập 3–40 ký tự: chữ không dấu, số, dấu chấm, gạch dưới, gạch ngang. Mật khẩu tạm sinh ngẫu nhiên; người dùng phải đổi ở lần đăng nhập đầu.</p>
      {msg && (
        <p className={msg.kind === 'ok' ? 'notice' : 'error'} role="status">
          {msg.text}
        </p>
      )}
      <h2>Danh sách ({rows?.length ?? 0})</h2>
      <table className="grid">
        <thead>
          <tr>
            <th>Tên đăng nhập</th>
            <th>Họ tên</th>
            <th>Vai trò</th>
            <th>Trạng thái</th>
            <th>Mật khẩu</th>
            <th>TOTP</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows?.map((a) => (
            <tr key={a.id} className={a.status === 'disabled' ? 'dim' : ''}>
              <td>
                <code>{a.username}</code>
              </td>
              <td>{a.fullName ?? ''}</td>
              <td>{ROLE[a.role]}</td>
              <td>{a.status === 'active' ? 'Đang dùng' : 'Đã khóa'}</td>
              <td>{a.mustChangePassword ? 'Tạm, chờ đổi' : 'Đã đặt'}</td>
              <td>{a.role === 'admin' ? (a.totpEnabled ? 'Đã bật' : 'Chưa bật') : ''}</td>
              <td className="actions">
                <Button surface="desktop" tier="sm" onClick={() => void reset(a)}>
                  Đặt lại mật khẩu
                </Button>
                {a.id !== meId && (
                  <Button surface="desktop" tier="sm" variant={a.status === 'active' ? 'danger' : 'normal'} onClick={() => void toggle(a)}>
                    {a.status === 'active' ? 'Khóa' : 'Mở khóa'}
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
