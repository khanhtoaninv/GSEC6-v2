// Trang Task Form (Spec 13.1c): danh sách 14 dạng, hoặc trang sửa chữ và tham số của một dạng.
import { formDef, type FormId } from '@gsec/content';
import { Button } from '@gsec/ui';
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import { Message } from '../app/Message';
import { UI } from '../app/ui';
import { useLoad } from '../app/useLoad';
import type { LeaveGuard } from '../app/useUnsaved';
import { FormEditor } from './FormEditor';
import { versionText } from './labels';

const FLOW = { batch: 'Cả bài', sequence: 'Từng đơn vị' } as const;
const GRADING = { key: 'Khóa', scale: 'Thang điểm', rubric: 'AI xét tiêu chí', none: 'Không chấm', softKey: 'Khóa mềm' } as const;

export function FormsPage({ api, guard, onOpenTask }: { api: Api; guard: LeaveGuard; onOpenTask: (id: string) => void }) {
  const { data, error, reload } = useLoad(useCallback(() => api.forms(), [api]));
  const [open, setOpen] = useState<FormId | null>(null);
  if (open) {
    return (
      <FormEditor
        key={open}
        api={api}
        id={open}
        guard={guard}
        onOpenTask={onOpenTask}
        onBack={() => {
          reload();
          setOpen(null);
        }}
      />
    );
  }
  return (
    <section>
      <div className="head">
        <h2>Task Form</h2>
      </div>
      <p className="muted small">Chữ cố định và tham số của từng dạng bài. Chưa sửa gì thì học sinh thấy đúng chữ mặc định của App. Nội dung riêng của bài sửa ở Kho Task.</p>
      <Message msg={error ? { kind: 'err', text: error } : null} />
      {!data && !error && <p className="muted">{UI.loading}</p>}
      {data && (
        <table className="grid">
          <thead>
            <tr>
              <th>Task Form</th>
              <th>Khuôn · chấm</th>
              <th>Phiên bản</th>
              <th>Mục đã sửa</th>
              <th>Số bài</th>
              <th>Bài ghi đè</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.forms.map((f) => {
              const def = formDef(f.id);
              return (
                <tr key={f.id}>
                  <td>{def.name}</td>
                  <td>
                    {FLOW[def.flow]} · {GRADING[def.grading]}
                  </td>
                  <td>{versionText(f)}</td>
                  <td>{f.edited}</td>
                  <td>{f.tasks}</td>
                  <td>{f.overridden}</td>
                  <td className="actions">
                    <Button surface="desktop" tier="sm" aria-label={`Sửa ${def.name}`} onClick={() => setOpen(f.id)}>
                      Sửa
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
