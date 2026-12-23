// Trình soạn của một bài đã có (Spec 13.1b, 13.1c): lưu nháp không đổi bản học sinh đang làm; xuất bản tự lưu trước.
import { checkTask, type Partner, type TaskDetail, type TaskDoc, type TaskRow } from '@gsec/content/private';
import { Button, IconButton, Icons } from '@gsec/ui';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, type Api } from '../../app/apiClient';
import { Message, type Msg } from '../../app/Message';
import { LoadError, Loading } from '../../app/states';
import { errorText } from '../../app/ui';
import { useSaveKey } from '../../app/useSaveKey';
import { useUnsaved, type LeaveGuard } from '../../app/useUnsaved';
import { EditorBar, Toc } from './EditorBar';
import { EditorForm, IssueList } from './EditorForm';
import { Manage } from './Manage';
import { Preview } from './Preview';

export interface TaskEditorProps {
  api: Api;
  id: string;
  rows: TaskRow[];
  guard: LeaveGuard;
  /** Câu báo mang từ trang trước (vừa tạo bài). */
  first: Msg | null;
  /** Bài trước và bài sau theo danh sách đang lọc. */
  before?: TaskRow | undefined;
  after?: TaskRow | undefined;
  onOpen: (id: string) => void;
  onBack: () => void;
  /** Kho Task cần tải lại: tên, trạng thái, Task ID đã đổi. */
  onChanged: () => void;
}

/** Một dòng: học sinh đang thấy gì, còn gì chưa đưa ra, và vì sao nút Xuất bản bị mờ. */
export function stateText(d: Pick<TaskDetail, 'archived' | 'status' | 'liveVersion' | 'version' | 'draft'>, dirty: boolean, todo: number): string {
  const live = d.status === 'published';
  const parts = [
    d.archived ? 'Đang ẩn, khôi phục ở phần Quản lý rồi mới xuất bản được' : live ? `Học sinh đang làm v${d.liveVersion ?? d.version}` : `Nháp v${d.version}, học sinh chưa mở được`,
    live && d.draft ? `bản nháp v${d.version} chưa xuất bản` : '',
    dirty ? 'có thay đổi chưa lưu' : live && !d.draft ? 'chưa có thay đổi' : '',
    todo > 0 ? `còn ${todo} việc cần sửa` : '',
  ];
  return parts.filter(Boolean).join(' · ');
}

export function TaskEditor({ api, id, rows, guard, first, before, after, onOpen, onBack, onChanged }: TaskEditorProps) {
  const [detail, setDetail] = useState<TaskDetail | null>(null);
  const [doc, setDoc] = useState<TaskDoc | null>(null);
  const [msg, setMsg] = useState<Msg | null>(first);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = detail !== null && doc !== null && doc !== detail.doc;
  const canLeave = useUnsaved(dirty, guard);

  /** `keep`: giữ phần đang soạn, chỉ lấy trạng thái mới. */
  const load = useCallback(
    async (keep = false) => {
      const d = await api.task(id);
      setDetail((old) => (keep && old ? { ...d, doc: old.doc } : d));
      if (!keep) setDoc(d.doc);
    },
    [api, id],
  );
  /** Tải lại từ đầu, bỏ phần đang soạn. */
  const refresh = useCallback(
    () =>
      load()
        .then(() => setLoadError(null))
        .catch((e: unknown) => setLoadError(errorText(e))),
    [load],
  );
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const codes = useMemo(() => new Set(rows.map((r) => r.code)), [rows]);
  const check = useMemo(() => (doc && detail ? checkTask(doc, { codes, target: detail.target }) : null), [doc, detail, codes]);

  /** Làm một việc rồi báo; `work` trả câu báo khi xong. */
  const act = async (work: () => Promise<string>, keep = false) => {
    setBusy(true);
    try {
      const text = await work();
      await load(keep);
      setMsg({ kind: 'ok', text });
      onChanged();
    } catch (e) {
      const stale = e instanceof ApiError && e.code === 'conflict' && !Array.isArray(e.body.issues);
      setMsg({ kind: 'err', text: stale ? 'Bài đã được sửa ở nơi khác sau khi bạn mở. Chép lại phần vừa sửa rồi bấm Tải lại.' : errorText(e) });
    } finally {
      setBusy(false);
    }
  };
  /** Lưu nếu có sửa. Lưu xong mà bước sau lỗi thì bản đang mở vẫn khớp với bản đã lưu. */
  const save = async () => {
    if (!doc || !detail || !dirty) return;
    await api.saveDraft(id, detail.updatedAt, doc);
    await load();
  };
  const publish = () =>
    act(async () => {
      await save();
      await api.publish(id);
      return 'Đã xuất bản. Lượt mở mới của học sinh dùng bản này.';
    });
  const pair = (p: Partner) =>
    act(async () => {
      await save();
      await api.publishWith(id, p.id);
      return `Đã xuất bản cả cặp với ${p.code}.`;
    });

  const canSave = detail !== null && check !== null && !busy && dirty && check.valid;
  const saveDraft = () => void act(async () => (await save(), 'Đã lưu nháp. Học sinh chưa thấy thay đổi này.'));
  useSaveKey(canSave ? saveDraft : null);

  if (!detail || !doc || !check) return <section>{loadError ? <LoadError text={loadError} onRetry={() => void refresh()} /> : <Loading />}</section>;
  const leaveTo = async (go: () => void) => {
    if (await canLeave()) go();
  };
  const nothingNew = !dirty && !detail.draft && detail.status === 'published';
  const step = (name: string, to: TaskRow | undefined, icon: ReactNode) => (
    <IconButton surface="desktop" tier="sm" label={to ? `${name}: ${to.code} ${to.title}` : name} disabled={!to} onClick={() => to && void leaveTo(() => onOpen(to.id))}>
      {icon}
    </IconButton>
  );
  return (
    <section>
      <EditorBar
        back="Kho Task"
        onBack={() => void leaveTo(onBack)}
        title={`${detail.doc.code} · ${doc.title}`}
        status={stateText(detail, dirty, check.issues.length)}
        below={<Toc doc={doc} issues={check.issues} saved />}
      >
        {step('Bài trước', before, <Icons.ChevronLeft size={16} aria-hidden="true" />)}
        {step('Bài sau', after, <Icons.ChevronRight size={16} aria-hidden="true" />)}
        <Button surface="desktop" tier="main" title="Ctrl/Cmd + S" disabled={!canSave} onClick={saveDraft}>
          Lưu nháp
        </Button>
        <Button surface="desktop" tier="main" variant="pri" disabled={busy || !check.valid || detail.archived || nothingNew} onClick={() => void publish()}>
          Xuất bản
        </Button>
      </EditorBar>
      <Message
        msg={msg}
        onClose={() => setMsg(null)}
        action={
          msg?.kind === 'err'
            ? {
                text: 'Tải lại',
                onClick: () =>
                  void leaveTo(() => {
                    setMsg(null);
                    void refresh();
                  }),
              }
            : undefined
        }
      />
      {loadError && <LoadError text={loadError} onRetry={() => void refresh()} />}
      <IssueList issues={check.issues} />
      <div className="editor">
        <div>
          <EditorForm
            api={api}
            doc={doc}
            onDoc={setDoc}
            issues={check.issues}
            detail={detail}
            rows={rows}
            base={detail}
            links={{
              onPair: (p) => void pair(p),
              onReviewed: () => void act(async () => (await api.reviewed(id), 'Đã ghi nhận rà lại.'), true),
              onOpen: (other) => void leaveTo(() => onOpen(other)),
            }}
          />
          <Manage api={api} detail={detail} dirty={dirty} busy={busy} act={act} onBack={onBack} onChanged={onChanged} onError={(text) => setMsg({ kind: 'err', text })} />
        </div>
        <Preview api={api} doc={doc} ready={check.valid} />
      </div>
    </section>
  );
}
