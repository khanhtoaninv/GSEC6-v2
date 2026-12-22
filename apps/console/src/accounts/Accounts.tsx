// Tài khoản (Spec 2.2 U2, 13.1): tạo học sinh/giáo viên/Admin với mật khẩu tạm, sửa hồ sơ, đặt lại, khóa/mở, tìm và lọc. Mọi thao tác ghi audit_log ở API.
import { Button } from '@gsec/ui';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Message, type Msg } from '../app/Message';
import type { Account, Api, Profile, Role } from '../app/apiClient';
import { errorText, tempPassword } from '../app/ui';
import { EditProfile } from './EditProfile';
import { NO_EXTRA, ProfileFields, phoneOk, type Extra } from './ProfileFields';

const ROLE: Record<Role, string> = { student: 'Học sinh', teacher: 'Giáo viên', admin: 'Admin' };

/** Bỏ dấu tiếng Việt để tìm "nguyen" ra "Nguyễn". */
const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/gi, 'd')
    .toLowerCase();

export function matches(a: Account, query: string, role: Role | ''): boolean {
  return (role === '' || a.role === role) && plain(`${a.username} ${a.fullName ?? ''}`).includes(plain(query.trim()));
}

/** SĐT rút gọn và các đồng ý đã ghi nhận. */
function parentText(a: Account): string {
  const parts = [a.phoneEnd ? `…${a.phoneEnd}` : '', a.zaloConsentAt === null ? '' : 'Zalo', a.recordingConsentAt === null ? '' : 'Ghi âm'];
  return parts.filter(Boolean).join(' · ') || 'Chưa có';
}

export function Accounts({ api, meId }: { api: Api; meId: string }) {
  const [rows, setRows] = useState<Account[] | null>(null);
  const [msg, setMsg] = useState<Msg | null>(null);
  const [role, setRole] = useState<Role>('student');
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [extra, setExtra] = useState<Extra>(NO_EXTRA);
  const [query, setQuery] = useState('');
  const [only, setOnly] = useState<Role | ''>('');
  const [editing, setEditing] = useState<string | null>(null);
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
    const phone = extra.phone.trim();
    const more = role === 'student' ? { ...(phone ? { parentPhone: phone } : {}), zaloConsent: extra.zalo, recordingConsent: extra.recording } : {};
    try {
      await api.createAccount({ role, username: username.trim(), tempPassword: pw, ...(role !== 'admin' && fullName.trim() ? { fullName: fullName.trim() } : {}), ...more });
      setMsg({ kind: 'ok', text: `Đã tạo "${username.trim().toLowerCase()}". Mật khẩu tạm (chỉ hiện một lần, gửi riêng cho người dùng): ${pw}` });
      setUsername('');
      setFullName('');
      setExtra(NO_EXTRA);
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

  const saveProfile = async (a: Account, p: Profile) => {
    try {
      await api.updateProfile(a.id, p);
      setMsg({ kind: 'ok', text: `Đã lưu hồ sơ "${a.username}".` });
      setEditing(null);
      load();
    } catch (x) {
      setMsg({ kind: 'err', text: errorText(x) });
    }
  };

  const shown = rows?.filter((a) => matches(a, query, only)) ?? [];
  const edited = rows?.find((a) => a.id === editing);
  const badPhone = role === 'student' && extra.phone.trim() !== '' && !phoneOk(extra.phone);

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
        {role !== 'admin' && (
          <label className="field">
            <span>{role === 'student' ? 'Họ tên học sinh' : 'Họ tên giáo viên'}</span>
            <input value={fullName} maxLength={80} autoComplete="off" onChange={(e) => setFullName(e.target.value)} />
          </label>
        )}
        {role === 'student' && <ProfileFields value={extra} onChange={setExtra} />}
        <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || badPhone || username.trim().length < 3}>
          Tạo với mật khẩu tạm
        </Button>
      </form>
      <p className="muted small">Tên đăng nhập 3–40 ký tự: chữ không dấu, số, dấu chấm, gạch dưới, gạch ngang. Mật khẩu tạm sinh ngẫu nhiên; người dùng phải đổi ở lần đăng nhập đầu. Số điện thoại gồm 10 số, được mã hóa khi lưu; chỉ đánh dấu đồng ý khi đã có xác nhận của phụ huynh.</p>
      <Message msg={msg} />
      <h2>
        Danh sách ({shown.length === (rows?.length ?? 0) ? shown.length : `${shown.length}/${rows?.length ?? 0}`})
      </h2>
      <div className="row-form">
        <label className="field">
          <span>Tìm theo tên</span>
          <input value={query} maxLength={80} type="search" autoComplete="off" onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label className="field">
          <span>Lọc theo vai trò</span>
          <select value={only} onChange={(e) => setOnly(e.target.value as Role | '')}>
            <option value="">Tất cả</option>
            {(Object.keys(ROLE) as Role[]).map((r) => (
              <option key={r} value={r}>
                {ROLE[r]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {edited && <EditProfile key={edited.id} account={edited} onSave={(p) => saveProfile(edited, p)} onClose={() => setEditing(null)} />}
      <table className="grid">
        <thead>
          <tr>
            <th>Tên đăng nhập</th>
            <th>Họ tên</th>
            <th>Vai trò</th>
            <th>Trạng thái</th>
            <th>Mật khẩu</th>
            <th>Phụ huynh</th>
            <th>TOTP</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {shown.map((a) => (
            <tr key={a.id} className={a.status === 'disabled' ? 'dim' : ''}>
              <td>
                <code>{a.username}</code>
              </td>
              <td>{a.fullName ?? ''}</td>
              <td>{ROLE[a.role]}</td>
              <td>{a.status === 'active' ? 'Đang dùng' : 'Đã khóa'}</td>
              <td>{a.mustChangePassword ? 'Tạm, chờ đổi' : 'Đã đặt'}</td>
              <td>{a.role === 'student' ? parentText(a) : ''}</td>
              <td>{a.role === 'admin' ? (a.totpEnabled ? 'Đã bật' : 'Chưa bật') : ''}</td>
              <td className="actions">
                <Button surface="desktop" tier="sm" onClick={() => setEditing(a.id)}>
                  Sửa hồ sơ
                </Button>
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
