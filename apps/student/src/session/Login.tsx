// Màn đăng nhập học sinh (Spec 2.2 U2, 5, 15; Kế hoạch v2 12.1 Q6): tên hoặc email + mật khẩu.
import type { Me } from '@gsec/content';
import { Avatar } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import { ApiError, type Api } from '../app/apiClient';
import { UI, fill } from '../app/ui';
import { Field, FormError } from './fields';

export function loginError(e: unknown): { text: string; vi: string | null } {
  if (e instanceof ApiError) {
    if (e.status === 401) return { text: UI.login.wrong, vi: UI.login.wrongVi };
    if (e.status === 429) {
      const min = Math.max(1, Math.ceil(Number(e.body.retryAfterMs ?? 0) / 60_000));
      return { text: fill(UI.login.locked, { min }), vi: fill(UI.login.lockedVi, { min }) };
    }
    if (e.status === 0) return { text: UI.offline, vi: null };
  }
  return { text: UI.error, vi: null };
}

export function Login({ api, onIn }: { api: Pick<Api, 'login'>; onIn: (me: Me) => void }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<{ text: string; vi: string | null } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!login.trim() || !password || busy) return;
    setBusy(true);
    setErr(null);
    try {
      const me = await api.login(login.trim(), password);
      if (me.role !== 'student' && me.role !== 'admin') {
        setErr({ text: UI.login.staff, vi: null });
        return;
      }
      onIn(me);
    } catch (x) {
      setErr(loginError(x));
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth">
      <div className="auth__brand">
        <Avatar who="coach" />
        <span>{UI.appName}</span>
      </div>
      <h1 className="auth__title">{UI.login.title}</h1>
      <p className="g-vi auth__vi">{UI.login.titleVi}</p>
      <form className="auth__form" onSubmit={(e) => void submit(e)} noValidate>
        <Field label={UI.login.user} value={login} onChange={setLogin} autoComplete="username" autoFocus invalid={Boolean(err)} />
        <Field label={UI.login.password} value={password} onChange={setPassword} type="password" autoComplete="current-password" invalid={Boolean(err)} />
        <FormError text={err?.text ?? null} vi={err?.vi ?? null} />
        <button type="submit" className="g-btn g-btn--phone-main auth__submit" disabled={busy || !login.trim() || !password}>
          {busy ? UI.login.busy : UI.login.submit}
        </button>
      </form>
      <p className="auth__note">{UI.login.forgot}</p>
    </main>
  );
}
