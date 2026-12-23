// Trang Task Form (Spec 13.1c): danh sách 14 dạng, hoặc trang sửa chữ và tham số của một dạng.
import { FORM_IDS, formDef, type FormId } from '@gsec/content';
import { Button } from '@gsec/ui';
import { useCallback } from 'react';
import type { Api } from '../app/apiClient';
import type { Nav } from '../app/nav';
import { LoadError, Loading } from '../app/states';
import { UI } from '../app/ui';
import { useLoad } from '../app/useLoad';
import type { LeaveGuard } from '../app/useUnsaved';
import { FormEditor } from './FormEditor';

const FLOW = { batch: 'Cả bài', sequence: 'Từng đơn vị' } as const;
const GRADING = { key: 'Khóa', scale: 'Thang điểm', rubric: 'AI xét tiêu chí', none: 'Không chấm', softKey: 'Khóa mềm' } as const;

export function FormsPage({ api, guard, nav, onOpenTask }: { api: Api; guard: LeaveGuard; nav: Nav; onOpenTask: (id: string) => void }) {
  const open = FORM_IDS.find((id) => id === nav.path[0]);
  if (open) {
    return (
      <FormEditor
        key={open}
        api={api}
        id={open}
        guard={guard}
        nav={nav}
        onOpenTask={onOpenTask}
        onBack={() => nav.go([])}
      />
    );
  }
  return <FormList api={api} onOpen={(id) => nav.go([id])} />;
}

/** Tách riêng để tải lại mỗi lần quay về, kể cả bằng nút Back của trình duyệt. */
function FormList({ api, onOpen }: { api: Api; onOpen: (id: FormId) => void }) {
  const { data, error, reload } = useLoad(useCallback(() => api.forms(), [api]));
  return (
    <section>
      <div className="head">
        <h2>Task Form</h2>
      </div>
      <p className="muted small">{UI.lead.forms}</p>
      {error && <LoadError text={error} onRetry={reload} />}
      {!data && !error && <Loading />}
      {data && (
        <table className="grid grid--main">
          <thead>
            <tr>
              <th>Task Form</th>
              <th>Cách làm · cách chấm</th>
              <th>Số bài</th>
              <th>Mục đã sửa</th>
              <th>Bài có chữ riêng</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.forms.map((f) => {
              const def = formDef(f.id);
              return (
                <tr key={f.id}>
                  <td>
                    {def.name}
                    {f.draft && <span className="tagline tagline--warn">Có bản nháp</span>}
                  </td>
                  <td>
                    {FLOW[def.flow]} · {GRADING[def.grading]}
                  </td>
                  <td data-label="Số bài">{f.tasks || ''}</td>
                  <td data-label="Mục đã sửa">{f.edited || ''}</td>
                  <td data-label="Bài có chữ riêng">{f.overridden || ''}</td>
                  <td className="actions">
                    <Button surface="desktop" tier="sm" aria-label={`Sửa ${def.name}`} onClick={() => onOpen(f.id)}>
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
