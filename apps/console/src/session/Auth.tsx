// Đăng nhập, đổi mật khẩu bắt buộc, bật TOTP của console (Spec 2.2; Kế hoạch v2 8.3, 12.1 Q4).
import type { Me } from '@gsec/content';
import { Button } from '@gsec/ui';
import { useState, type FormEvent, type ReactNode } from 'react';
import { ApiError, type Api } from '../app/apiClient';
import { UI, errorText, fill } from '../app/ui';

function Box({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <main className="auth">
      <p className="brand">{UI.title}</p>
      <h1>{title}</h1>
      {lead && <p className="muted">{lead}</p>}
      {children}
    </main>
  );
}

function Input({ label, value, onChange, type = 'text', autoComplete, inputMode }: { label: string; value: string; onChange: (v: string) => void; type?: string; autoComplete: string; inputMode?: 'numeric' }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type={type} value={value} autoComplete={autoComplete} inputMode={inputMode} maxLength={200} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

/** Số phút phải đợi khi bị khóa vì thử sai nhiều lần. */
const waitMinutes = (e: ApiError) => Math.max(1, Math.ceil(Number(e.body.retryAfterMs ?? 0) / 60_000));

export function loginErrorText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.code === 'invalid_login') return UI.login.wrong;
    if (e.code === 'invalid_totp') return UI.login.wrongTotp;
    if (e.status === 429) return fill(UI.login.locked, { min: waitMinutes(e) });
  }
  return errorText(e);
}

export function Login({ api, onIn }: { api: Pick<Api, 'login'>; onIn: (me: Me) => void }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [totp, setTotp] = useState('');
  const [needTotp, setNeedTotp] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const me = await api.login(login.trim(), password, needTotp ? totp.trim() : undefined);
      if (me.role === 'student') setErr(UI.login.student);
      else onIn(me);
    } catch (x) {
      if (x instanceof ApiError && x.code === 'totp_required') setNeedTotp(true);
      else setErr(loginErrorText(x));
      if (x instanceof ApiError && x.code === 'invalid_totp') setTotp('');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Box title={UI.login.title}>
      <form className="form" onSubmit={(e) => void submit(e)}>
        <Input label={UI.login.user} value={login} onChange={setLogin} autoComplete="username" />
        <Input label={UI.login.password} value={password} onChange={setPassword} type="password" autoComplete="current-password" />
        {needTotp && (
          <>
            <Input label={UI.login.totp} value={totp} onChange={setTotp} autoComplete="one-time-code" inputMode="numeric" />
            <p className="muted small">{UI.login.totpHelp}</p>
          </>
        )}
        <p className="error" role="alert">
          {err ?? ''}
        </p>
        <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy || !login.trim() || !password}>
          {UI.login.submit}
        </Button>
      </form>
    </Box>
  );
}

export function changeErrorText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return UI.change.wrong;
    if (e.status === 429) return fill(UI.change.locked, { min: waitMinutes(e) });
    if (e.code === 'weak_password') return Array.isArray(e.body.problems) && (e.body.problems as string[]).includes('same') ? UI.change.same : UI.change.short;
  }
  return errorText(e);
}

export function ChangePassword({ api, onDone }: { api: Pick<Api, 'changePassword'>; onDone: (me: Me) => void }) {
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (next !== again) return setErr(UI.change.mismatch);
    if ([...next].length < 12) return setErr(UI.change.short);
    try {
      onDone(await api.changePassword(cur, next));
    } catch (x) {
      setErr(changeErrorText(x));
    }
  };
  return (
    <Box title={UI.change.title} lead={UI.change.lead}>
      <form className="form" onSubmit={(e) => void submit(e)}>
        <Input label={UI.change.current} value={cur} onChange={setCur} type="password" autoComplete="current-password" />
        <Input label={UI.change.next} value={next} onChange={setNext} type="password" autoComplete="new-password" />
        <Input label={UI.change.again} value={again} onChange={setAgain} type="password" autoComplete="new-password" />
        <p className="error" role="alert">
          {err ?? ''}
        </p>
        <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={!cur || !next || !again}>
          {UI.change.submit}
        </Button>
      </form>
    </Box>
  );
}

export function TotpSetup({ api, onDone }: { api: Pick<Api, 'totpSetup' | 'totpEnable'>; onDone: () => void }) {
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const start = async () => {
    try {
      setSetup(await api.totpSetup());
    } catch (x) {
      setErr(errorText(x));
    }
  };
  const enable = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.totpEnable(code.trim());
      onDone();
    } catch (x) {
      setErr(x instanceof ApiError && x.code === 'invalid_totp' ? UI.totp.wrong : errorText(x));
    }
  };
  return (
    <Box title={UI.totp.title} lead={UI.totp.lead}>
      {!setup ? (
        <Button surface="desktop" tier="main" variant="pri" onClick={() => void start()}>
          {UI.totp.start}
        </Button>
      ) : (
        <form className="form" onSubmit={(e) => void enable(e)}>
          <p>{UI.totp.step1}</p>
          <p className="muted small">{UI.totp.secret}</p>
          <code className="secret">{setup.secret.replace(/(.{4})/g, '$1 ').trim()}</code>
          <p className="muted small">{UI.totp.uri}</p>
          <code className="secret small">{setup.uri}</code>
          <p>{UI.totp.step2}</p>
          <Input label={UI.login.totp} value={code} onChange={setCode} autoComplete="one-time-code" inputMode="numeric" />
          <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={!/^\d{6}$/.test(code.trim())}>
            {UI.totp.enable}
          </Button>
        </form>
      )}
      <p className="error" role="alert">
        {err ?? ''}
      </p>
    </Box>
  );
}
