// Console: kiểm phiên → đăng nhập (+ xác thực hai bước) → đổi mật khẩu (nếu bắt buộc) → bật xác thực hai bước (Admin ngoài dev) → công cụ.
import type { Me } from '@gsec/content';
import { Icons } from '@gsec/ui';
import { useCallback, useEffect, useRef, useState } from 'react';
import { version } from '../../package.json';
import { Accounts } from '../accounts/Accounts';
import { ClassesPage } from '../classes/ClassesPage';
import { ExtrasPage } from '../extras/ExtrasPage';
import { FormsPage } from '../forms/FormsPage';
import { MonitorPage } from '../monitor/MonitorPage';
import { ChangePassword, Login, TotpSetup } from '../session/Auth';
import { SettingsPage } from '../settings/SettingsPage';
import { Tasks } from '../tasks/Tasks';
import { api as realApi, type Api } from './apiClient';
import { AskProvider } from './ask';
import { Menu } from './Menu';
import { usePlace, type Nav } from './nav';
import { UI, fill } from './ui';
import { useFocusKeep } from './useFocusKeep';
import type { MayLeave } from './useUnsaved';

type Session = { kind: 'loading' } | { kind: 'out' } | { kind: 'in'; me: Me };
const PAGES = ['accounts', 'classes', 'tasks', 'forms', 'extras', 'settings', 'monitor'] as const;
type Page = (typeof PAGES)[number];
/** Trang có danh sách rồi tới từng mục: bấm lại tên trang là về danh sách. */
const NESTED: readonly Page[] = ['classes', 'tasks', 'forms'];

export function App({ api = realApi }: { api?: Api }) {
  const [session, setSession] = useState<Session>({ kind: 'loading' });
  useEffect(() => {
    api
      .me()
      .then((me) => setSession(me.role === 'student' ? { kind: 'out' } : { kind: 'in', me }))
      .catch(() => setSession({ kind: 'out' }));
  }, [api]);
  const signOut = useCallback(() => {
    // Người đăng nhập sau không mở lại đúng chỗ người trước đang xem.
    history.replaceState(null, '', '#/');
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
    <AskProvider>
      <Shell api={api} me={me} onSignOut={signOut} />
    </AskProvider>
  );
}

/** Khung sau khi đăng nhập: một hàng đầu trang và trang đang mở theo địa chỉ. */
function Shell({ api, me, onSignOut }: { api: Api; me: Me; onSignOut: () => void }) {
  useFocusKeep();
  // Trang đang có phần chưa lưu đặt hàm hỏi vào đây.
  const guard = useRef<MayLeave | null>(null);
  const { place, open } = usePlace(guard);
  const mayLeave = async () => (await guard.current?.()) ?? true;
  const admin = me.role === 'admin';
  // Giáo viên chỉ có Lớp học; địa chỉ lạ thì về trang đầu.
  const home: Page = admin ? 'accounts' : 'classes';
  const known = PAGES.find((p) => p === place.page && (admin || p === 'classes'));
  const page = known ?? home;
  const nav: Nav = {
    path: known ? place.path : [],
    query: known ? place.query : {},
    go: (path, query, replace) => open({ page, path, query: query ?? (known ? place.query : {}) }, replace),
  };
  const leaveFor = async (p: Page, path: readonly string[] = []) => {
    if (p === page && path.length === 0 && !(NESTED.includes(p) && nav.path.length > 0)) return;
    if (await mayLeave()) open({ page: p, path, query: {} });
  };
  const openTask = (id: string) => void leaveFor('tasks', [id]);
  /** Báo lỗi chỉ giữ mã 5 số; bài có thể đã đổi mã hay bị xóa. */
  const openCode = async (code: string) => {
    const task = (await api.tasks()).tasks.find((t) => t.code === code);
    if (task) openTask(task.id);
    return task !== undefined;
  };
  const name = me.displayName ?? me.username;

  return (
    <div className="page">
      <header className="bar">
        <h1>{UI.title}</h1>
        {admin && (
          <>
            <nav className="tabs" aria-label="Công cụ">
              {PAGES.map((p) => (
                <button key={p} type="button" className={page === p ? 'tab tab--on' : 'tab'} aria-current={page === p ? 'page' : undefined} onClick={() => void leaveFor(p)}>
                  {UI.nav[p]}
                </button>
              ))}
            </nav>
            <Menu className="tabs-menu" tier="main" label={fill(UI.menu.pages, { page: UI.nav[page] })} items={PAGES.map((p) => ({ text: UI.nav[p], onSelect: () => void leaveFor(p) }))}>
              <Icons.Menu size={16} aria-hidden="true" />
              {UI.nav[page]}
            </Menu>
          </>
        )}
        <Menu
          className="bar__me"
          tier="main"
          label={fill(UI.menu.me, { name })}
          info={
            <>
              <b>{name}</b>
              <br />
              {UI.role[me.role]} · {fill(UI.version, { v: version })}
            </>
          }
          items={[{ text: UI.signOut, onSelect: () => void mayLeave().then((yes) => yes && onSignOut()) }]}
        >
          <Icons.User size={18} aria-hidden="true" />
        </Menu>
      </header>
      {page === 'accounts' && <Accounts api={api} meId={me.id} nav={nav} />}
      {page === 'classes' && <ClassesPage api={api} admin={admin} nav={nav} />}
      {page === 'tasks' && <Tasks api={api} guard={guard} nav={nav} />}
      {page === 'forms' && <FormsPage api={api} guard={guard} nav={nav} onOpenTask={openTask} />}
      {page === 'extras' && <ExtrasPage api={api} onOpenTask={openTask} />}
      {page === 'settings' && <SettingsPage api={api} guard={guard} nav={nav} />}
      {page === 'monitor' && <MonitorPage api={api} nav={nav} onOpenCode={openCode} />}
    </div>
  );
}
