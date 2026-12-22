// Console: kiểm phiên → đăng nhập (+ TOTP) → đổi mật khẩu (nếu bắt buộc) → bật TOTP (Admin ngoài dev) → công cụ Admin.
import type { Me } from '@gsec/content';
import { Button } from '@gsec/ui';
import { useCallback, useEffect, useState } from 'react';
import { Accounts } from '../accounts/Accounts';
import { ChangePassword, Login, TotpSetup } from '../session/Auth';
import { Tasks } from '../tasks/Tasks';
import { api as realApi, type Api } from './apiClient';
import { UI } from './ui';

type Session = { kind: 'loading' } | { kind: 'out' } | { kind: 'in'; me: Me };
type Page = 'accounts' | 'tasks';

export function App({ api = realApi }: { api?: Api }) {
  const [session, setSession] = useState<Session>({ kind: 'loading' });
  const [page, setPage] = useState<Page>('accounts');
  useEffect(() => {
    api
      .me()
      .then((me) => setSession(me.role === 'student' ? { kind: 'out' } : { kind: 'in', me }))
      .catch(() => setSession({ kind: 'out' }));
  }, [api]);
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
            {me.username} · {me.role === 'admin' ? 'Admin' : 'Giáo viên'}
          </p>
        </div>
        {me.role === 'admin' && (
          <nav className="tabs" aria-label="Công cụ">
            {(['accounts', 'tasks'] as Page[]).map((p) => (
              <button key={p} type="button" className={page === p ? 'tab tab--on' : 'tab'} aria-current={page === p ? 'page' : undefined} onClick={() => setPage(p)}>
                {UI.nav[p]}
              </button>
            ))}
          </nav>
        )}
        <Button surface="desktop" tier="main" variant="ghost" onClick={signOut}>
          {UI.signOut}
        </Button>
      </header>
      {me.role !== 'admin' ? <p className="muted">{UI.teacher}</p> : page === 'accounts' ? <Accounts api={api} meId={me.id} /> : <Tasks api={api} />}
    </div>
  );
}
