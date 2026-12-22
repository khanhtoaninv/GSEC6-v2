// Màn Cấu hình (Spec 13.1 mục 5, 13.1c lớp 1): nguồn dịch vụ, hạn mức, câu Coach chung, chữ trong tin Zalo. Mỗi mục lưu riêng,
// có hiệu lực ngay, không có bản nháp. Khóa dịch vụ không nằm ở đây.
import { CHAT_TEXTS } from '@gsec/content';
import { PARENT_TEXTS, PARENT_TEXT_MAX, checkTexts, type Issue, type SettingKey, type SettingsView } from '@gsec/content/private';
import { useCallback, useEffect, useState } from 'react';
import { ApiError, type Api } from '../app/apiClient';
import { Message, type Msg } from '../app/Message';
import { UI, errorText } from '../app/ui';
import { useUnsaved, type LeaveGuard } from '../app/useUnsaved';
import { LimitsBox, ParentBox, ServicesBox, TextsBox } from './sections';

const TABS = { services: 'Dịch vụ và hạn mức', chat: 'Câu Coach chung', parent: 'Tin Zalo' } as const;
type Tab = keyof typeof TABS;
type Values = { [K in SettingKey]: SettingsView[K]['value'] };

const same = (a: Record<string, unknown>, b: Record<string, unknown>) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((k) => a[k] === b[k]);
};

export function SettingsPage({ api, guard }: { api: Api; guard: LeaveGuard }) {
  const [view, setView] = useState<SettingsView | null>(null);
  /** Phần đang sửa, chưa lưu. */
  const [draft, setDraft] = useState<Partial<Values>>({});
  const [tab, setTab] = useState<Tab>('services');
  const [msg, setMsg] = useState<Msg | null>(null);
  const [busy, setBusy] = useState(false);
  const changed = (key: SettingKey) => {
    const mine = draft[key];
    return view !== null && mine !== undefined && !same(mine, view[key].value);
  };
  useUnsaved((['services', 'limits', 'chat', 'parent'] as const).some(changed), guard);

  const load = useCallback(async () => setView(await api.settings()), [api]);
  useEffect(() => {
    load().catch((e: unknown) => setMsg({ kind: 'err', text: errorText(e) }));
  }, [load]);

  if (!view) return <section>{msg ? <Message msg={msg} /> : <p className="muted">{UI.loading}</p>}</section>;

  const drop = (key: SettingKey) =>
    setDraft((d) => {
      const next = { ...d };
      delete next[key];
      return next;
    });
  const save = async (key: SettingKey, done: string) => {
    const value = draft[key];
    if (!value) return;
    setBusy(true);
    try {
      await api.saveSetting(key, view[key].savedAt, value);
      await load();
      drop(key);
      setMsg({ kind: 'ok', text: done });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'conflict') {
        // Lấy bản mới để lần lưu sau không bị chặn; phần đang sửa vẫn còn trên màn.
        await load().catch(() => undefined);
        setMsg({ kind: 'err', text: 'Mục này vừa được đổi ở nơi khác. Đã tải bản mới, phần bạn sửa vẫn còn. Xem lại rồi bấm Lưu lần nữa.' });
      } else setMsg({ kind: 'err', text: errorText(e) });
    } finally {
      setBusy(false);
    }
  };
  const section = <K extends SettingKey>(key: K, issues: Issue[] = []) => ({
    value: (draft[key] ?? view[key].value) as Values[K],
    onChange: (v: Values[K]) => setDraft((d) => ({ ...d, [key]: v })),
    issues,
    canSave: !busy && changed(key) && issues.length === 0,
    canReset: !busy && changed(key),
    onReset: () => drop(key),
  });
  const chat = draft.chat ?? view.chat.value;
  const parent = draft.parent ?? view.parent.value;
  const saveServices = () => {
    const off = Object.entries(draft.services ?? {}).some(([k, v]) => v === 'off' && view.services.value[k] !== 'off');
    if (off && !window.confirm('Tắt dịch vụ này? App báo cho học sinh là dịch vụ đang tạm dừng, cho tới khi bật lại.')) return;
    void save('services', 'Đã lưu nguồn dịch vụ. Có hiệu lực ngay.');
  };
  return (
    <section>
      <div className="head">
        <h2>Cấu hình</h2>
      </div>
      <p className="muted small">Áp dụng cho toàn App, có hiệu lực ngay khi lưu. Điểm đạt và chữ của từng dạng bài nằm ở trang Task Form.</p>
      <nav className="sub" aria-label="Phần của Cấu hình">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            className={tab === t ? 'tab tab--on' : 'tab'}
            aria-current={tab === t ? 'page' : undefined}
            onClick={() => {
              setMsg(null);
              setTab(t);
            }}
          >
            {TABS[t]}
          </button>
        ))}
      </nav>
      <Message msg={msg} />
      {tab === 'services' && (
        <>
          <ServicesBox {...section('services')} sources={view.sources} onSave={saveServices} />
          <LimitsBox {...section('limits')} onSave={() => void save('limits', 'Đã lưu hạn mức. Có hiệu lực ngay.')} />
        </>
      )}
      {tab === 'chat' && <TextsBox {...section('chat', checkTexts(CHAT_TEXTS, chat))} onSave={() => void save('chat', 'Đã lưu. Học sinh thấy câu mới ở lần mở App kế tiếp.')} />}
      {tab === 'parent' && <ParentBox {...section('parent', checkTexts(PARENT_TEXTS, parent, PARENT_TEXT_MAX))} onSave={() => void save('parent', 'Đã lưu. Tin gửi từ lượt chạy kế tiếp dùng chữ mới.')} />}
    </section>
  );
}
