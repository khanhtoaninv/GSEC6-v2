// "Báo lỗi" trong menu ☰ (Q6 của GĐ4): một ô gõ tối đa 500 ký tự, kèm mã bài đang mở; Admin đọc ở màn Giám sát.
import { ProblemApi } from '@gsec/content';
import { Button } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import { version } from '../../package.json';
import { ApiError, type Api } from '../app/apiClient';
import { Sheet } from '../app/Sheet';
import { UI, fill } from '../app/ui';

const T = UI.problem;

export function problemError(e: unknown): string {
  if (e instanceof ApiError && e.status === 0) return UI.classes.offline;
  return e instanceof ApiError && e.code === 'rate_limited' ? fill(T.limit, { max: ProblemApi.PROBLEMS_PER_DAY }) : UI.classes.error;
}

export interface ProblemScreenProps {
  api: Pick<Api, 'reportProblem'>;
  /** Mã bài mở gần nhất trong chat. */
  code: string | null;
  onClose: () => void;
  onExpired: () => void;
}

export function ProblemScreen({ api, code, onClose, onExpired }: ProblemScreenProps) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !text.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      const { left } = await api.reportProblem({ text: text.trim(), code, version });
      setText('');
      setMsg({ ok: true, text: fill(T.thanks, { n: left }) });
    } catch (x) {
      // Gửi lỗi thì chữ vẫn còn trong ô để gửi lại.
      if (x instanceof ApiError && x.status === 401) onExpired();
      else setMsg({ ok: false, text: problemError(x) });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet title={T.title} onClose={onClose}>
      <p className="sheet__lead">{T.lead}</p>
      <p className="sheet__help">{code ? fill(T.code, { code }) : T.noCode}</p>
      <form onSubmit={(e) => void send(e)}>
        <h3 className="sheet__label" id="problem-label">
          {T.label}
        </h3>
        <textarea className="sheet__area" aria-labelledby="problem-label" value={text} maxLength={ProblemApi.PROBLEM_MAX} placeholder={T.placeholder} onChange={(e) => setText(e.target.value)} />
        <p className="sheet__count">{fill(T.count, { n: text.length, max: ProblemApi.PROBLEM_MAX })}</p>
        <Button surface="phone" tier="main" variant="pri" type="submit" disabled={busy || !text.trim()}>
          {busy ? T.sending : T.send}
        </Button>
        <p className="sheet__help">{T.privacy}</p>
      </form>
      <p className={msg?.ok ? 'sheet__msg sheet__msg--ok' : 'sheet__msg'} role="status">
        {msg?.text}
      </p>
    </Sheet>
  );
}
