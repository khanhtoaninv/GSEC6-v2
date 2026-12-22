// Màn "Lớp học" của học sinh (Spec 10.4a mục 7): lời mời đang chờ, nhập mã lớp kèm thẻ xem trước, lớp của em.
// Chỉ khi học sinh bấm chấp nhận mới vào lớp; trước đó màn nói rõ giáo viên sẽ xem gì.
import { parseClassCode } from '@gsec/codes';
import type { ClassCard, ClassPreview, MyClasses } from '@gsec/content';
import { Button, Icons } from '@gsec/ui';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError, type Api } from '../app/apiClient';
import { UI, fill } from '../app/ui';
import { CodeInput } from './CodeInput';

const T = UI.classes;
type Msg = { ok: boolean; text: string };

/** Câu báo lỗi khi tìm lớp, chấp nhận hoặc rời lớp. */
export function classError(e: unknown): string {
  if (!(e instanceof ApiError)) return T.error;
  if (e.status === 0) return T.offline;
  if (e.code === 'rate_limited') return fill(T.locked, { min: Math.max(1, Math.ceil(Number(e.body.retryAfterMs ?? 0) / 60_000)) });
  if (e.code === 'conflict') return T.already;
  if (e.code === 'invalid') return T.badCode;
  if (e.code === 'not_found' && typeof e.body.remaining === 'number') return fill(T.notFound, { n: e.body.remaining });
  return e.code === 'not_found' ? T.gone : T.error;
}

function info(k: ClassCard): string {
  return fill(T.info, { grade: k.grade, teacher: k.teacher ? fill(T.teacher, { name: k.teacher }) : T.noTeacher, n: k.students });
}

function ClassBox({ k, children }: { k: ClassCard; children: ReactNode }) {
  return (
    <div className="class">
      <h3>{k.name}</h3>
      <p className="class__info">{info(k)}</p>
      {children}
    </div>
  );
}

export interface ClassesScreenProps {
  api: Pick<Api, 'previewClass' | 'joinClass' | 'leaveClass' | 'answerInvite'>;
  /** null khi đang tải. */
  data: MyClasses | null;
  /** Tải lại lớp và danh sách mã sau khi vào hoặc rời lớp. */
  onChanged: () => void;
  onClose: () => void;
  onExpired: () => void;
}

export function ClassesScreen({ api, data, onChanged, onClose, onExpired }: ClassesScreenProps) {
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState<ClassPreview | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  // Đang xem trước đúng lớp đã mời thì chỉ hiện thẻ xem trước.
  const invites = data?.invites.filter((k) => k.id !== preview?.inviteId) ?? [];
  useEffect(() => back.current?.focus(), []);

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      await work();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) onExpired();
      else {
        setMsg({ ok: false, text: classError(e) });
        // Lời mời vừa bị hủy, hoặc em đã bị bỏ khỏi lớp: lấy lại danh sách mới.
        if (e instanceof ApiError && e.code === 'not_found' && e.body.remaining === undefined) onChanged();
      }
    } finally {
      setBusy(false);
    }
  };
  const done = (text: string) => {
    setMsg({ ok: true, text });
    onChanged();
  };

  const find = (e: FormEvent) => {
    e.preventDefault();
    setPreview(null);
    // Mã có ký tự không dùng trong mã lớp: báo ngay, không tốn một lần nhập.
    if (!parseClassCode(code)) {
      setMsg({ ok: false, text: T.badCode });
      return;
    }
    void run(async () => setPreview(await api.previewClass(code)));
  };
  const join = (k: ClassPreview) =>
    void run(async () => {
      await api.joinClass(code);
      setPreview(null);
      setCode('');
      done(fill(T.joined, { name: k.name }));
    });
  const answer = (k: ClassCard & { id: string }, how: 'accept' | 'decline') =>
    void run(async () => {
      await api.answerInvite(k.id, how);
      done(how === 'accept' ? fill(T.joined, { name: k.name }) : T.declined);
    });
  const leave = (k: ClassCard & { id: string }) =>
    void run(async () => {
      await api.leaveClass(k.id);
      setLeaving(null);
      done(fill(T.left, { name: k.name }));
    });

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={T.title} lang="vi">
      <header className="sheet__top">
        <button ref={back} type="button" className="g-btn g-btn--phone-main g-btn--round" aria-label={T.back} title={T.back} onClick={onClose}>
          <Icons.ChevronLeft size={20} aria-hidden="true" />
        </button>
        <h2>{T.title}</h2>
      </header>
      <div className="sheet__body">
        <p className={msg?.ok ? 'sheet__msg sheet__msg--ok' : 'sheet__msg'} role="status">
          {msg?.text}
        </p>

        {invites.length > 0 && (
          <section aria-label={T.invites}>
            <h3 className="sheet__label">{T.invites}</h3>
            {invites.map((k) => (
              <ClassBox key={k.id} k={k}>
                <p className="class__sees">{fill(T.sees, { grade: k.grade })}</p>
                <div className="class__row">
                  <Button surface="phone" tier="secondary" variant="pri" disabled={busy} onClick={() => answer(k, 'accept')}>
                    {T.accept}
                  </Button>
                  <Button surface="phone" tier="secondary" disabled={busy} onClick={() => answer(k, 'decline')}>
                    {T.decline}
                  </Button>
                </div>
              </ClassBox>
            ))}
          </section>
        )}

        <section aria-label={T.enter}>
          <h3 className="sheet__label">{T.enter}</h3>
          <form onSubmit={find}>
            <CodeInput
              value={code}
              label={T.code}
              onChange={(v) => {
                setCode(v);
                setPreview(null);
                setMsg(null);
              }}
            />
            <p className="sheet__help">{T.enterHelp}</p>
            {!preview && (
              <Button surface="phone" tier="main" type="submit" disabled={busy || code.length < 6}>
                {busy ? T.finding : T.find}
              </Button>
            )}
          </form>
          {preview && (
            <ClassBox k={preview}>
              {preview.joined ? (
                <p className="class__sees">{T.already}</p>
              ) : (
                <>
                  <p className="class__sees">{fill(T.sees, { grade: preview.grade })}</p>
                  <div className="class__stack">
                    <Button surface="phone" tier="main" variant="pri" disabled={busy} onClick={() => join(preview)}>
                      {T.join}
                    </Button>
                    <Button
                      surface="phone"
                      tier="main"
                      disabled={busy}
                      onClick={() => {
                        setPreview(null);
                        setCode('');
                      }}
                    >
                      {T.notMine}
                    </Button>
                  </div>
                </>
              )}
            </ClassBox>
          )}
        </section>

        <section aria-label={T.mine}>
          <h3 className="sheet__label">{T.mine}</h3>
          {data === null && <p className="sheet__help">{T.loading}</p>}
          {data?.classes.length === 0 && <p className="sheet__help">{T.none}</p>}
          {data?.classes.map((k) => (
            <ClassBox key={k.id} k={k}>
              {leaving === k.id && <p className="class__sees">{fill(T.leaveAsk, { name: k.name })}</p>}
              <div className="class__row">
                <Button surface="phone" tier="secondary" variant="danger" disabled={busy} onClick={() => (leaving === k.id ? leave(k) : setLeaving(k.id))}>
                  {T.leave}
                </Button>
                {leaving === k.id && (
                  <Button surface="phone" tier="secondary" disabled={busy} onClick={() => setLeaving(null)}>
                    {T.stay}
                  </Button>
                )}
              </div>
            </ClassBox>
          ))}
        </section>
      </div>
    </div>
  );
}
