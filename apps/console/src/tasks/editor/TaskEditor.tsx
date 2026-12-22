// Trình soạn của một bài đã có (Spec 13.1b, 13.1c): lưu nháp không đổi bản học sinh đang làm; xuất bản tự lưu trước.
import { checkTask, type Partner, type TaskDetail, type TaskDoc, type TaskRow } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, type Api } from '../../app/apiClient';
import { Message, type Msg } from '../../app/Message';
import { UI, errorText } from '../../app/ui';
import { useUnsaved, type LeaveGuard } from '../../app/useUnsaved';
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
  onOpen: (id: string) => void;
  onBack: () => void;
  /** Kho Task cần tải lại: tên, trạng thái, Task ID đã đổi. */
  onChanged: () => void;
}

const stateText = (d: TaskDetail) =>
  d.archived ? 'Đang ẩn' : d.status === 'published' ? `Học sinh đang làm v${d.liveVersion ?? d.version}${d.draft ? ` · bản nháp v${d.version} chưa xuất bản` : ''}` : `Nháp v${d.version}, học sinh chưa mở được`;

export function TaskEditor({ api, id, rows, guard, first, onOpen, onBack, onChanged }: TaskEditorProps) {
  const [detail, setDetail] = useState<TaskDetail | null>(null);
  const [doc, setDoc] = useState<TaskDoc | null>(null);
  const [msg, setMsg] = useState<Msg | null>(first);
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
  useEffect(() => {
    load().catch((e: unknown) => setMsg({ kind: 'err', text: errorText(e) }));
  }, [load]);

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

  if (!detail || !doc || !check) return <section>{msg ? <Message msg={msg} /> : <p className="muted">{UI.loading}</p>}</section>;
  return (
    <section>
      <div className="head">
        <Button surface="desktop" tier="sm" onClick={() => canLeave() && onBack()}>
          ← Kho Task
        </Button>
        <h2>
          {detail.doc.code} · {doc.title}
        </h2>
        <Button surface="desktop" tier="main" disabled={busy || !dirty || !check.valid} onClick={() => void act(async () => (await save(), 'Đã lưu nháp. Học sinh chưa thấy thay đổi này.'))}>
          Lưu nháp
        </Button>
        <Button surface="desktop" tier="main" variant="pri" disabled={busy || !check.valid || detail.archived || (!dirty && !detail.draft && detail.status === 'published')} onClick={() => void publish()}>
          Xuất bản
        </Button>
      </div>
      <p className="muted small">
        {stateText(detail)}
        {dirty ? ' · có thay đổi chưa lưu' : ''}
      </p>
      <Message msg={msg} />
      {msg?.kind === 'err' && (
        <Button
          surface="desktop"
          tier="sm"
          onClick={() => {
            if (!canLeave()) return;
            load()
              .then(() => setMsg(null))
              .catch((e: unknown) => setMsg({ kind: 'err', text: errorText(e) }));
          }}
        >
          Tải lại
        </Button>
      )}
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
              onOpen: (other) => canLeave() && onOpen(other),
            }}
          />
          <Manage api={api} detail={detail} dirty={dirty} busy={busy} act={act} onBack={onBack} onChanged={onChanged} onError={(text) => setMsg({ kind: 'err', text })} />
        </div>
        <Preview api={api} doc={doc} ready={check.valid} />
      </div>
    </section>
  );
}
