// Sửa một Task Form (Spec 13.1c): chữ, tham số, cấu trúc (chỉ xem), mã đang dùng; xem trước bằng một bài thật với chữ đang soạn.
// Lưu nháp không đổi bản học sinh đang dùng; lượt đang làm giữ phiên bản đã ghim.
import { formDef, type FormId } from '@gsec/content';
import { checkFormLayer, newTask, sameLayer, type FormDetail, type FormLayer, type TaskDoc } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, type Api } from '../app/apiClient';
import { Message, type Msg } from '../app/Message';
import { useAsk } from '../app/ask';
import type { Nav } from '../app/nav';
import { LoadError, Loading } from '../app/states';
import { errorText } from '../app/ui';
import { useSaveKey } from '../app/useSaveKey';
import { useUnsaved, type LeaveGuard } from '../app/useUnsaved';
import { EditorBar } from '../tasks/editor/EditorBar';
import { SelectBox } from '../tasks/editor/fields/basic';
import { Preview } from '../tasks/editor/Preview';
import { versionText } from './labels';
import { ParamsTab, StructureTab, TasksTab, TextsTab } from './tabs';

const TABS = { texts: 'Chữ', params: 'Tham số', structure: 'Cấu trúc', tasks: 'Mã đang dùng' } as const;
type Tab = keyof typeof TABS;
/** Mã chỉ để dựng bài mẫu trống khi chưa có bài nào dùng dạng này; không lưu vào đâu. */
const SAMPLE_CODE = '69999';

export interface FormEditorProps {
  api: Api;
  id: FormId;
  guard: LeaveGuard;
  nav: Nav;
  onBack: () => void;
  onOpenTask: (id: string) => void;
}

/** Bài để xem trước: bài đầu tiên của dạng, đổi được; không có bài thì khung trống. */
function useSample(api: Api, id: FormId, detail: FormDetail | null) {
  const [taskId, setTaskId] = useState<string | null>(null);
  const [doc, setDoc] = useState<TaskDoc | null>(null);
  const chosen = taskId ?? detail?.tasks[0]?.id ?? null;
  const ready = detail !== null;
  useEffect(() => {
    if (!ready) return undefined;
    if (chosen === null) {
      setDoc(newTask(id, SAMPLE_CODE));
      return undefined;
    }
    let live = true;
    api
      .task(chosen)
      .then((t) => live && setDoc(t.doc))
      .catch(() => live && setDoc(newTask(id, SAMPLE_CODE)));
    return () => {
      live = false;
    };
  }, [api, id, chosen, ready]);
  return { doc, chosen, setTaskId };
}

export function FormEditor({ api, id, guard, nav, onBack, onOpenTask }: FormEditorProps) {
  const ask = useAsk();
  const def = formDef(id);
  const [detail, setDetail] = useState<FormDetail | null>(null);
  const [layer, setLayer] = useState<FormLayer>({ texts: {}, params: {} });
  const tab = (Object.keys(TABS) as Tab[]).find((t) => t === nav.path[1]) ?? 'texts';
  const [msg, setMsg] = useState<Msg | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sample = useSample(api, id, detail);
  const dirty = detail !== null && !sameLayer(id, detail, layer);
  const canLeave = useUnsaved(dirty, guard);
  const issues = useMemo(() => checkFormLayer(id, layer), [id, layer]);

  const load = useCallback(async () => {
    const d = await api.form(id);
    setDetail(d);
    setLayer({ texts: d.texts, params: d.params });
    return d;
  }, [api, id]);
  const refresh = useCallback(() => {
    load()
      .then(() => {
        setMsg(null);
        setLoadError(null);
      })
      .catch((e: unknown) => setLoadError(errorText(e)));
  }, [load]);
  useEffect(refresh, [refresh]);

  const act = async (work: () => Promise<string>) => {
    setBusy(true);
    try {
      setMsg({ kind: 'ok', text: await work() });
    } catch (e) {
      const stale = e instanceof ApiError && e.code === 'conflict';
      setMsg({ kind: 'err', text: stale ? 'Task Form đã được sửa ở nơi khác sau khi bạn mở. Chép lại phần vừa sửa rồi bấm Tải lại.' : errorText(e) });
    } finally {
      setBusy(false);
    }
  };
  const save = async (base: FormDetail) => {
    await api.saveForm(id, base, layer);
    return load();
  };
  const blocked = busy || issues.length > 0;
  const canSave = detail !== null && !blocked && dirty;
  const saveDraft = () => void act(async () => (detail && (await save(detail)), 'Đã lưu nháp. Học sinh chưa thấy thay đổi này.'));
  useSaveKey(canSave ? saveDraft : null);

  if (!detail) return <section>{loadError ? <LoadError text={loadError} onRetry={refresh} /> : <Loading />}</section>;
  const leaveTo = async (go: () => void) => {
    if (await canLeave()) go();
  };
  const publish = async () => {
    const text = `${detail.tasks.length} bài dùng dạng này đổi theo ở lượt mở mới. Lượt đang làm giữ chữ cũ.`;
    if (!(await ask({ title: `Xuất bản Task Form "${def.name}"?`, text, yes: 'Xuất bản' }))) return;
    await act(async () => {
      const at = dirty ? await save(detail) : detail;
      await api.publishForm(id, at);
      await load();
      return 'Đã xuất bản. Lượt mở mới của học sinh dùng bản này.';
    });
  };
  const status = [versionText(detail), dirty ? 'có thay đổi chưa lưu' : detail.draft ? '' : 'chưa có thay đổi', issues.length > 0 ? `${issues.length} chỗ chưa hợp lệ, cần sửa trước khi lưu` : ''].filter(Boolean).join(' · ');
  const paneProps = { def, layer, issues, tasks: detail.tasks, onLayer: setLayer };
  return (
    <section>
      <EditorBar back="Task Form" onBack={() => void leaveTo(onBack)} title={def.name} status={status}>
        <Button surface="desktop" tier="main" title="Ctrl/Cmd + S" disabled={!canSave} onClick={saveDraft}>
          Lưu nháp
        </Button>
        <Button surface="desktop" tier="main" variant="pri" disabled={blocked || (!dirty && !detail.draft)} onClick={() => void publish()}>
          Xuất bản
        </Button>
      </EditorBar>
      <Message msg={msg} onClose={() => setMsg(null)} action={msg?.kind === 'err' ? { text: 'Tải lại', onClick: () => void leaveTo(refresh) } : undefined} />
      {loadError && <LoadError text={loadError} onRetry={refresh} />}
      <nav className="sub" aria-label="Phần của Task Form">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} type="button" className={tab === t ? 'tab tab--on' : 'tab'} aria-current={tab === t ? 'page' : undefined} onClick={() => nav.go([id, t], undefined, true)}>
            {TABS[t]}
          </button>
        ))}
      </nav>
      <div className="editor">
        <div>
          {tab === 'texts' && <TextsTab {...paneProps} />}
          {tab === 'params' && <ParamsTab {...paneProps} />}
          {tab === 'structure' && <StructureTab id={id} />}
          {tab === 'tasks' && <TasksTab tasks={detail.tasks} onOpen={onOpenTask} />}
        </div>
        <div className="preview-side">
          {detail.tasks.length > 0 && <SelectBox label="Bài để xem trước" value={sample.chosen ?? ''} options={detail.tasks.map((t) => [t.id, `${t.code} · ${t.title}`] as const)} onChange={(v) => v && sample.setTaskId(v)} />}
          {sample.doc && <Preview api={api} doc={sample.doc} ready={issues.length === 0} layer={layer} />}
        </div>
      </div>
    </section>
  );
}
