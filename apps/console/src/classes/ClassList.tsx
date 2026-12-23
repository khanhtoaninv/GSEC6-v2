// Lớp của tôi: tạo lớp theo khối, xem mã lớp (Spec 10.4a mục 1, 6a).
import { Button } from '@gsec/ui';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Message, type Msg } from '../app/Message';
import type { Account, Api } from '../app/apiClient';
import { LoadError, Loading } from '../app/states';
import { errorText } from '../app/ui';
import { useLoad } from '../app/useLoad';

export const GRADES = [6, 7, 8, 9];

export function ClassList({ api, admin, onOpen }: { api: Api; admin: boolean; onOpen: (id: string) => void }) {
  const { data, error, reload } = useLoad(useCallback(() => api.classes(), [api]));
  const [name, setName] = useState('');
  const [grade, setGrade] = useState(6);
  const [teachers, setTeachers] = useState<Account[]>([]);
  const [teacherId, setTeacherId] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);

  useEffect(() => {
    if (!admin) return;
    api
      .accounts()
      .then((r) => setTeachers(r.accounts.filter((a) => a.role === 'teacher' && a.status === 'active')))
      .catch((e: unknown) => setMsg({ kind: 'err', text: errorText(e) }));
  }, [api, admin]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createClass({ name: name.trim(), grade, ...(admin ? { teacherId } : {}) });
      setMsg({ kind: 'ok', text: `Đã tạo lớp "${name.trim()}".` });
      setName('');
      reload();
    } catch (x) {
      setMsg({ kind: 'err', text: errorText(x) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <h2>Tạo lớp</h2>
      <form className="row-form" onSubmit={(e) => void create(e)}>
        <label className="field">
          <span>Tên lớp</span>
          <input value={name} maxLength={60} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>Khối</span>
          <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                Khối {g}
              </option>
            ))}
          </select>
        </label>
        {admin && (
          <label className="field">
            <span>Giáo viên</span>
            <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
              <option value="">Chọn giáo viên</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName ? `${t.fullName} (${t.username})` : t.username}
                </option>
              ))}
            </select>
          </label>
        )}
        <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || !name.trim() || (admin && !teacherId)}>
          Tạo lớp
        </Button>
      </form>
      <Message msg={msg} onClose={() => setMsg(null)} />
      {error && <LoadError text={error} onRetry={reload} />}
      <h2>{admin ? 'Mọi lớp' : 'Lớp của tôi'}</h2>
      {!data && !error && <Loading />}
      {data?.classes.length === 0 && <p className="muted">Chưa có lớp nào.</p>}
      {data && data.classes.length > 0 && (
        <table className="grid grid--main">
          <thead>
            <tr>
              <th>Lớp</th>
              <th>Khối</th>
              {admin && <th>Giáo viên</th>}
              <th>Mã lớp</th>
              <th>Học sinh</th>
              <th>Lời mời chờ</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.classes.map((k) => (
              <tr key={k.id}>
                <td>{k.name}</td>
                <td data-label="Khối">{k.grade}</td>
                {admin && <td data-label="Giáo viên">{k.teacher ?? 'Chưa ghi tên'}</td>}
                <td data-label="Mã lớp">
                  <code>{k.joinCode}</code>
                </td>
                <td data-label="Học sinh">{k.students}</td>
                <td data-label="Lời mời chờ">{k.pending}</td>
                <td className="actions">
                  <Button surface="desktop" tier="sm" aria-label={`Mở lớp ${k.name}`} onClick={() => onOpen(k.id)}>
                    Mở lớp
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
