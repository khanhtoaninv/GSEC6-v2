// Màn đổi mật khẩu bắt buộc ở lần đăng nhập đầu và sau khi Admin đặt lại (Spec 2.2 U2; ADR 0003).
import type { Me } from '@gsec/content';
import { Avatar } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import { ApiError, type Api } from '../app/apiClient';
import { UI, fill } from '../app/ui';
import { Field, FormError, waitMinutes } from './fields';

export const MIN_STUDENT_PASSWORD = 8;

/** Kiểm ở máy trước khi gửi (máy chủ vẫn kiểm lại theo vai trò). */
export function checkNew(current: string, next: string, again: string): string | null {
  if ([...next].length < MIN_STUDENT_PASSWORD) return UI.change.short;
  if (next === current) return UI.change.same;
  if (next !== again) return UI.change.mismatch;
  return null;
}

export function changeError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return UI.change.wrong;
    if (e.status === 429) return fill(UI.change.locked, { min: waitMinutes(e) });
    if (e.code === 'weak_password') {
      const p = Array.isArray(e.body.problems) ? (e.body.problems as string[]) : [];
      return p.includes('same') ? UI.change.same : UI.change.short;
    }
    if (e.status === 0) return UI.offline;
  }
  return UI.error;
}

export function ChangePassword({ api, onDone }: { api: Pick<Api, 'changePassword'>; onDone: (me: Me) => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const local = checkNew(current, next, again);
    if (local) {
      setErr(local);
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      onDone(await api.changePassword(current, next));
    } catch (x) {
      setErr(changeError(x));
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
      <h1 className="auth__title">{UI.change.title}</h1>
      <p className="auth__lead">{UI.change.lead}</p>
      <p className="g-vi auth__vi" lang="vi">
        {UI.change.leadVi}
      </p>
      <form className="auth__form" onSubmit={(e) => void submit(e)} noValidate>
        <Field label={UI.change.current} value={current} onChange={setCurrent} type="password" autoComplete="current-password" autoFocus />
        <Field label={UI.change.next} value={next} onChange={setNext} type="password" autoComplete="new-password" />
        <p className="auth__rule">
          {UI.change.rule}{' '}
          <span className="g-vi" lang="vi">
            {UI.change.ruleVi}
          </span>
        </p>
        <Field label={UI.change.again} value={again} onChange={setAgain} type="password" autoComplete="new-password" />
        <FormError text={err} />
        <button type="submit" className="g-btn g-btn--phone-main g-btn--pri auth__submit" disabled={busy || !current || !next || !again}>
          {busy ? UI.change.busy : UI.change.submit}
        </button>
      </form>
    </main>
  );
}
