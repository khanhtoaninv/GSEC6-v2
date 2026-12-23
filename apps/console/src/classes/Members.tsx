// Học sinh trong lớp và lời mời đang chờ. Giáo viên không tự thêm học sinh: chỉ mời, học sinh tự chấp nhận (Spec 10.4a mục 4).
import type { ClassDetail } from '@gsec/content';
import { Button } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import type { Api } from '../app/apiClient';
import { useAsk } from '../app/ask';
import { dateText } from './labels';

interface Props {
  api: Api;
  k: ClassDetail;
  /** Chạy thao tác, báo kết quả, tải lại lớp; trả false khi lỗi. */
  act: (work: () => Promise<unknown>, done: string) => Promise<boolean>;
  onStudent: (id: string) => void;
}

export function Members({ api, k, act, onStudent }: Props) {
  const ask = useAsk();
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);

  const invite = async (e: FormEvent) => {
    e.preventDefault();
    const name = username.trim();
    setBusy(true);
    if (await act(() => api.invite(k.id, name), `Đã ghi lời mời "${name}". Nếu tên đăng nhập đúng, học sinh sẽ thấy lời mời trong App.`)) setUsername('');
    setBusy(false);
  };
  const remove = async (id: string, name: string) => {
    if (!(await ask({ title: `Bỏ ${name} khỏi lớp?`, text: 'Kết quả vẫn giữ trên tài khoản học sinh, nhưng bạn không xem được nữa.', yes: 'Bỏ khỏi lớp', danger: true }))) return;
    await act(() => api.removeStudent(k.id, id), `Đã bỏ ${name} khỏi lớp.`);
  };

  return (
    <>
      <form className="row-form" onSubmit={(e) => void invite(e)}>
        <label className="field">
          <span>Mời theo tên đăng nhập</span>
          <input value={username} maxLength={40} autoComplete="off" onChange={(e) => setUsername(e.target.value)} />
        </label>
        <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || username.trim().length < 3}>
          Gửi lời mời
        </Button>
      </form>
      {k.invites.length > 0 && (
        <>
          <h2>Lời mời đang chờ ({k.invites.length})</h2>
          <table className="grid grid--main">
            <tbody>
              {k.invites.map((i) => (
                <tr key={i.id}>
                  <td>
                    <code>{i.username}</code>
                  </td>
                  <td>{dateText(i.createdAt)}</td>
                  <td className="actions">
                    <Button surface="desktop" tier="sm" variant="danger" aria-label={`Hủy lời mời ${i.username}`} onClick={() => void act(() => api.cancelInvite(k.id, i.id), `Đã hủy lời mời "${i.username}".`)}>
                      Hủy lời mời
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
      <h2>Học sinh ({k.members.length})</h2>
      {k.members.length === 0 ? (
        <p className="muted">Chưa có học sinh nào. Gửi mã lớp hoặc lời mời; học sinh chấp nhận thì tên hiện ở đây.</p>
      ) : (
        <table className="grid grid--main">
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Tên đăng nhập</th>
              <th>Vào lớp</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {k.members.map((m) => (
              <tr key={m.id}>
                <td>
                  <button type="button" className="linkbtn" onClick={() => onStudent(m.id)}>
                    {m.name}
                  </button>
                </td>
                <td>
                  <code>{m.username}</code>
                </td>
                <td data-label="Vào lớp">{dateText(m.joinedAt)}</td>
                <td className="actions">
                  <Button surface="desktop" tier="sm" variant="danger" aria-label={`Bỏ khỏi lớp: ${m.name}`} onClick={() => void remove(m.id, m.name)}>
                    Bỏ khỏi lớp
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
