// Console: kiểm phiên → đăng nhập (+ TOTP) → đổi mật khẩu (nếu bắt buộc) → bật TOTP (Admin ngoài dev) → công cụ Admin.
import type { Me } from '@gsec/content';
import { Button } from '@gsec/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { version } from '../../package.json';
import { Accounts } from '../accounts/Accounts';
import { ClassesPage } from '../classes/ClassesPage';
import { ChangePassword, Login, TotpSetup } from '../session/Auth';
import { Tasks } from '../tasks/Tasks';
import { api as realApi, type Api } from './apiClient';
import { UI, fill } from './ui';

type Session = { kind: 'loading' } | { kind: 'out' } | { kind: 'in'; me: Me };
type Page = 'accounts' | 'classes' | 'tasks';

export function App({ api = realApi }: { api?: Api }) {
  const [session, setSession] = useState<Session>({ kind: 'loading' });
  const [page, setPage] = useState<Page>('accounts');
  useEffect(() => {
    api
      .me()
      .then((me) => setSession(me.role === 'student' ? { kind: 'out' } : { kind: 'in', me }))
      .catch(() => setSession({ kind: 'out' }));
  }, [api]);
  // Trang đang có phần chưa lưu đặt hàm hỏi vào đây.
  const guard = useRef<(() => boolean) | null>(null);
  const mayLeave = () => guard.current?.() ?? true;
  const signOut = useCallback(() => {
    api
      .logout()
      .catch(() => undefined)
      .finally(() => setSession({ kind: 'out' }));
  }, [api]);

  if (session.kind === 'loading') return <p className="page muted">{UI.loading}</p>;
  if (session.kind === 'out') return <Login api={api} onIn={(me) => setSession({ kind: 'in', me })} />;
  const me = session.me;
  if (me.role === 'student') return <Login api={api} onIn={(m) => setSession({ kind: 'in', me: m })} />;
  if (me.mustChangePassword) return <ChangePassword api={api} onDone={(m) => setSession({ kind: 'in', me: m })} />;
  if (me.totpRequired) return <TotpSetup api={api} onDone={() => setSession({ kind: 'in', me: { ...me, totpRequired: false } })} />;

  return (
    <div className="page">
      <header className="bar">
        <div>
          <h1>{UI.title}</h1>
          <p className="muted small">
            {me.displayName ?? me.username} · {me.role === 'admin' ? 'Admin' : 'Giáo viên'} · {fill(UI.version, { v: version })}
          </p>
        </div>
        {me.role === 'admin' && (
          <nav className="tabs" aria-label="Công cụ">
            {(['accounts', 'classes', 'tasks'] as Page[]).map((p) => (
              <button key={p} type="button" className={page === p ? 'tab tab--on' : 'tab'} aria-current={page === p ? 'page' : undefined} onClick={() => p !== page && mayLeave() && setPage(p)}>
                {UI.nav[p]}
              </button>
            ))}
          </nav>
        )}
        <Button surface="desktop" tier="main" variant="ghost" onClick={() => mayLeave() && signOut()}>
          {UI.signOut}
        </Button>
      </header>
      {me.role === 'admin' && page === 'accounts' && <Accounts api={api} meId={me.id} />}
      {me.role === 'admin' && page === 'tasks' && <Tasks api={api} guard={guard} />}
      {(me.role === 'teacher' || page === 'classes') && <ClassesPage api={api} admin={me.role === 'admin'} />}
    </div>
  );
}
