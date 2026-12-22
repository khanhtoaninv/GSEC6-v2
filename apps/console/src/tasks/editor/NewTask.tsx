// "+ Task" (Spec 13.1 mục 2, 13.1c): trang tạo bài riêng. Chọn Khối, Unit, Lesson, Task và Task Form rồi nhập nội dung;
// dữ liệu nằm trên trang tới khi lưu, thoát giữa chừng không để lại bài rỗng.
import { formatCode, isValidAddress, type TaskAddress } from '@gsec/codes';
import { FORM_DEFS, formDef, resolveFormTexts, type FormId } from '@gsec/content';
import { checkTask, newTask, type TaskDoc, type TaskRow } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useMemo, useState } from 'react';
import { ApiError, type Api } from '../../app/apiClient';
import { Message, type Msg } from '../../app/Message';
import { errorText } from '../../app/ui';
import { useUnsaved, type LeaveGuard } from '../../app/useUnsaved';
import { NumberBox, SelectBox } from './fields/basic';
import { EditorForm, IssueList } from './EditorForm';
import { Preview } from './Preview';

const DEFAULT_FORM: FormId = 'choose.matrix';
const forms = FORM_DEFS.map((d) => [d.id, d.name] as const);

/** Số Task còn trống đầu tiên của Lesson. */
export function freeTaskNo(rows: readonly { code: string }[], a: Omit<TaskAddress, 'taskNo'>): number {
  const used = new Set(rows.map((r) => r.code));
  for (let n = 1; n <= 9; n++) if (!used.has(formatCode({ ...a, taskNo: n }))) return n;
  return 9;
}

export interface NewTaskProps {
  api: Api;
  rows: TaskRow[];
  guard: LeaveGuard;
  /** Khối, Unit đang lọc ở Kho Task. */
  start: { grade: number; unit: number };
  onBack: () => void;
  onCreated: (id: string, msg: Msg) => void;
}

export function NewTask({ api, rows, guard, start, onBack, onCreated }: NewTaskProps) {
  const [at, setAt] = useState<TaskAddress>(() => ({ ...start, lesson: 1, taskNo: freeTaskNo(rows, { ...start, lesson: 1 }) }));
  const [doc, setDoc] = useState<TaskDoc>(() => newTask(DEFAULT_FORM, formatCode(at)));
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);
  const canLeave = useUnsaved(touched, guard);
  const codes = useMemo(() => new Set(rows.map((r) => r.code)), [rows]);
  // Đích `dev`: ở đây chỉ cần biết lưu được chưa và còn chỗ nào chưa nhập; API kiểm lại theo môi trường khi xuất bản.
  const check = useMemo(() => checkTask(doc, { codes, target: 'dev' }), [doc, codes]);
  const valid = isValidAddress(at);
  const clash = valid && codes.has(doc.code);
  const base = useMemo(() => ({ texts: resolveFormTexts(formDef(doc.form)), params: formDef(doc.form).params as Record<string, unknown> }), [doc.form]);

  const place = (part: Partial<TaskAddress>) => {
    const next = { ...at, ...part };
    // Đổi Khối, Unit, Lesson thì gợi ý lại số Task trống.
    if (part.taskNo === undefined && isValidAddress({ ...next, taskNo: 1 })) next.taskNo = freeTaskNo(rows, next);
    setAt(next);
    if (isValidAddress(next)) setDoc((d) => ({ ...d, code: formatCode(next) }));
  };
  const setForm = (form: FormId) => {
    if (form === doc.form || (touched && !window.confirm('Đổi Task Form sẽ xóa phần nội dung đã nhập. Tên bài và lời dẫn vẫn giữ. Đổi?'))) return;
    const { title, intro, introVi, tag, optional, provisional } = doc;
    setDoc({ ...newTask(form, doc.code), title, intro, introVi, tag, ...(optional ? { optional } : {}), provisional });
  };
  const save = async (publish: boolean) => {
    setBusy(true);
    let id: string;
    try {
      id = (await api.createTask(doc)).id;
    } catch (e) {
      const dup = e instanceof ApiError && e.code === 'conflict';
      setMsg({ kind: 'err', text: dup ? `Đã có bài mang mã ${doc.code}. Chọn số Task khác.` : errorText(e) });
      setBusy(false);
      return;
    }
    let done: Msg = { kind: 'ok', text: `Đã tạo ${doc.code} ở trạng thái nháp.` };
    if (publish) {
      try {
        await api.publish(id);
        done = { kind: 'ok', text: `Đã tạo và xuất bản ${doc.code}.` };
      } catch (e) {
        done = { kind: 'err', text: `Đã tạo ${doc.code} ở trạng thái nháp. ${errorText(e)}` };
      }
    }
    onCreated(id, done);
  };
  const blocked = busy || !valid || clash || !check.valid;
  return (
    <section>
      <div className="head">
        <Button surface="desktop" tier="sm" onClick={() => canLeave() && onBack()}>
          ← Kho Task
        </Button>
        <h2>Tạo Task mới</h2>
        <Button surface="desktop" tier="main" disabled={blocked} onClick={() => void save(false)}>
          Lưu nháp
        </Button>
        <Button surface="desktop" tier="main" variant="pri" disabled={blocked || !check.publishable} onClick={() => void save(true)}>
          Lưu và xuất bản
        </Button>
      </div>
      <Message msg={msg} />
      <div className="row-form">
        <SelectBox label="Khối" value={String(at.grade)} options={[6, 7, 8, 9].map((g) => [String(g), `Khối ${g}`] as const)} onChange={(v) => place({ grade: Number(v) })} />
        <NumberBox label="Unit" value={at.unit} min={1} max={99} onChange={(v) => place({ unit: v ?? 1 })} />
        <NumberBox label="Lesson" value={at.lesson} min={1} max={9} onChange={(v) => place({ lesson: v ?? 1 })} />
        <NumberBox label="Task" value={at.taskNo} min={1} max={9} onChange={(v) => place({ taskNo: v ?? 1 })} />
        <SelectBox label="Task Form" value={doc.form} options={forms} onChange={(v) => v && setForm(v as FormId)} />
      </div>
      <p className={valid && !clash ? 'muted small' : 'error small'} role="status">
        {!valid ? 'Ngoài giới hạn: Unit 1–99, Lesson 1–9, Task 1–9.' : clash ? `Đã có bài mang mã ${doc.code}.` : `Task ID: ${doc.code}. Audio và xuất bản cả cặp làm sau khi lưu nháp.`}
      </p>
      <IssueList issues={check.issues} />
      <div className="editor">
        <EditorForm
          key={doc.form}
          api={api}
          doc={doc}
          onDoc={(d) => {
            setTouched(true);
            setDoc(d);
          }}
          issues={check.issues}
          detail={null}
          rows={rows}
          base={base}
          links={null}
        />
        <Preview api={api} doc={doc} ready={check.valid} />
      </div>
    </section>
  );
}
