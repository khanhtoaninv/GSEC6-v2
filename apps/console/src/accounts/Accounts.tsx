// Tài khoản (Spec 2.2 U2, 13.1): danh sách, tìm, lọc; tạo, sửa hồ sơ, đặt lại mật khẩu, khóa/mở. Mọi thao tác ghi audit_log ở API.
import { Button } from '@gsec/ui';
import { useCallback, useState } from 'react';
import { Menu } from '../app/Menu';
import { Message, type Msg } from '../app/Message';
import type { Account, Api, Profile, Role } from '../app/apiClient';
import { useAsk } from '../app/ask';
import type { Nav } from '../app/nav';
import { SortTh, readSort, sortBy, writeSort, type Sort } from '../app/sort';
import { LoadError, Loading, NoMatch } from '../app/states';
import { UI, errorText, tempPassword } from '../app/ui';
import { useLoad } from '../app/useLoad';
import { CreateAccount, ROLES, type NewAccount } from './CreateAccount';
import { EditProfile } from './EditProfile';
import { TempPassword } from './TempPassword';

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

/** Chỉ nêu trạng thái khác bình thường (Spec 5.2). */
export function accountTags(a: Account): string[] {
  return [a.status === 'disabled' ? 'Đã khóa' : '', a.mustChangePassword ? 'Mật khẩu tạm' : '', a.role === 'admin' && !a.totpEnabled ? 'Chưa bật xác thực hai bước' : ''].filter(Boolean);
}

const SORTS = ['username', 'name', 'role'] as const;
type SortKey = (typeof SORTS)[number];
const sortText = (a: Account, by: SortKey) => (by === 'username' ? a.username : by === 'name' ? (a.fullName ?? '') : UI.role[a.role]);
const newPassword = (role: Role) => tempPassword(role === 'student' ? 10 : 16);

export function Accounts({ api, meId, nav }: { api: Api; meId: string; nav: Nav }) {
  const ask = useAsk();
  const { data, error, reload } = useLoad(useCallback(() => api.accounts(), [api]));
  const [msg, setMsg] = useState<Msg | null>(null);
  // Từ khóa tìm là tên người dùng nên không đưa vào địa chỉ.
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [temp, setTemp] = useState<{ title: string; password: string } | null>(null);
  const only = ROLES.find((r) => r === nav.query.role) ?? '';
  const sort = readSort<SortKey>(nav.query.sort, SORTS, 'username');
  const setOnly = (role: string) => nav.go(nav.path, { ...nav.query, role }, true);
  const setSort = (s: Sort<SortKey>) => nav.go(nav.path, { ...nav.query, sort: writeSort(s) }, true);

  const create = async (a: NewAccount) => {
    const password = newPassword(a.role);
    try {
      await api.createAccount({ ...a, tempPassword: password });
    } catch (x) {
      return errorText(x);
    }
    setCreating(false);
    setTemp({ title: `Đã tạo "${a.username.toLowerCase()}"`, password });
    reload();
    return null;
  };
  const saveProfile = async (a: Account, p: Profile) => {
    try {
      await api.updateProfile(a.id, p);
    } catch (x) {
      return errorText(x);
    }
    setEditing(null);
    setMsg({ kind: 'ok', text: `Đã lưu hồ sơ "${a.username}".` });
    reload();
    return null;
  };
  const reset = async (a: Account) => {
    if (!(await ask({ title: `Đặt lại mật khẩu của "${a.username}"?`, text: 'Người dùng bị đăng xuất khỏi mọi thiết bị.', yes: 'Đặt lại mật khẩu', danger: true }))) return;
    const password = newPassword(a.role);
    try {
      await api.resetPassword(a.id, password);
      setTemp({ title: `Mật khẩu tạm mới của "${a.username}"`, password });
      reload();
    } catch (x) {
      setMsg({ kind: 'err', text: errorText(x) });
    }
  };
  const toggle = async (a: Account) => {
    const lock = a.status === 'active';
    if (lock && !(await ask({ title: `Khóa tài khoản "${a.username}"?`, text: 'Người dùng bị đăng xuất và không đăng nhập được cho tới khi mở lại.', yes: 'Khóa tài khoản', danger: true }))) return;
    try {
      await api.setStatus(a.id, lock ? 'disabled' : 'active');
      setMsg({ kind: 'ok', text: `Đã ${lock ? 'khóa' : 'mở'} "${a.username}".` });
      reload();
    } catch (x) {
      setMsg({ kind: 'err', text: errorText(x) });
    }
  };

  const rows = data?.accounts ?? [];
  const shown = sortBy(
    rows.filter((a) => matches(a, query, only)),
    sort,
    sortText,
  );
  const edited = rows.find((a) => a.id === editing);
  return (
    <section>
      <div className="head toolbar">
        <h2>
          {UI.nav.accounts}
          {data && ` (${shown.length === rows.length ? rows.length : `${shown.length}/${rows.length}`})`}
        </h2>
        <label className="field">
          <span>Tìm theo tên</span>
          <input value={query} maxLength={80} type="search" autoComplete="off" placeholder="Tìm theo tên" onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label className="field">
          <span>Lọc theo vai trò</span>
          <select value={only} onChange={(e) => setOnly(e.target.value)}>
            <option value="">Mọi vai trò</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {UI.role[r]}
              </option>
            ))}
          </select>
        </label>
        <Button surface="desktop" tier="main" variant="pri" onClick={() => setCreating(true)}>
          + Tài khoản
        </Button>
      </div>
      <Message msg={msg} onClose={() => setMsg(null)} />
      {error && <LoadError text={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && rows.length === 0 && <p className="muted">Chưa có tài khoản nào.</p>}
      {rows.length > 0 && shown.length === 0 && (
        <NoMatch
          text="Không có tài khoản nào khớp."
          onClear={() => {
            setQuery('');
            setOnly('');
          }}
        />
      )}
      {shown.length > 0 && (
        <table className="grid grid--main">
          <thead>
            <tr>
              <SortTh label="Tên đăng nhập" by="username" sort={sort} onSort={setSort} />
              <SortTh label="Họ tên" by="name" sort={sort} onSort={setSort} />
              <SortTh label="Vai trò" by="role" sort={sort} onSort={setSort} />
              <th>Phụ huynh</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {shown.map((a) => (
              <tr key={a.id} className={a.status === 'disabled' ? 'dim' : undefined}>
                <td>
                  <code>{a.username}</code>
                </td>
                <td>
                  {a.fullName}
                  {accountTags(a).map((t) => (
                    <span key={t} className="tagline tagline--warn">
                      {t}
                    </span>
                  ))}
                </td>
                <td>{UI.role[a.role]}</td>
                <td data-label="Phụ huynh">{a.role === 'student' ? parentText(a) : ''}</td>
                <td className="actions">
                  <Button surface="desktop" tier="sm" aria-label={`Sửa hồ sơ ${a.username}`} onClick={() => setEditing(a.id)}>
                    Sửa
                  </Button>
                  <Menu
                    label={`Thao tác khác với ${a.username}`}
                    items={[
                      { text: 'Đặt lại mật khẩu', onSelect: () => void reset(a) },
                      ...(a.id === meId ? [] : [{ text: a.status === 'active' ? 'Khóa' : 'Mở khóa', danger: a.status === 'active', onSelect: () => void toggle(a) }]),
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {creating && <CreateAccount onCreate={create} onClose={() => setCreating(false)} />}
      {edited && <EditProfile key={edited.id} account={edited} onSave={(p) => saveProfile(edited, p)} onClose={() => setEditing(null)} />}
      {temp && <TempPassword {...temp} onClose={() => setTemp(null)} />}
    </section>
  );
}
