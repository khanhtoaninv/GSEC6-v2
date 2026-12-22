// Trang Kho Task: danh sách, trình soạn một bài, hoặc trang tạo bài mới.
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import type { Msg } from '../app/Message';
import { useLoad } from '../app/useLoad';
import type { LeaveGuard } from '../app/useUnsaved';
import { NewTask } from './editor/NewTask';
import { TaskEditor } from './editor/TaskEditor';
import { NO_FILTER, TaskList, type Filter } from './TaskList';

type View = { kind: 'list' } | { kind: 'new' } | { kind: 'edit'; id: string; msg: Msg | null };

/** `start`: bài mở sẵn khi đi từ trang Task Form hoặc Nội dung phụ. */
export function Tasks({ api, guard, start = null }: { api: Api; guard: LeaveGuard; start?: string | null }) {
  const { data: lib, error, reload } = useLoad(useCallback(() => api.tasks(), [api]));
  const [filter, setFilter] = useState<Filter>(NO_FILTER);
  const [view, setView] = useState<View>(start === null ? { kind: 'list' } : { kind: 'edit', id: start, msg: null });
  const rows = lib?.tasks ?? [];
  const back = () => setView({ kind: 'list' });
  const edit = (id: string, msg: Msg | null = null) => setView({ kind: 'edit', id, msg });

  if (view.kind === 'edit') return <TaskEditor key={view.id} api={api} id={view.id} rows={rows} guard={guard} first={view.msg} onOpen={edit} onBack={back} onChanged={reload} />;
  if (view.kind === 'new') {
    return (
      <NewTask
        api={api}
        rows={rows}
        guard={guard}
        start={{ grade: Number(filter.grade) || 6, unit: Number(filter.unit) || 1 }}
        onBack={back}
        onCreated={(id, msg) => {
          reload();
          edit(id, msg);
        }}
      />
    );
  }
  return <TaskList api={api} lib={lib} error={error} filter={filter} onFilter={setFilter} onReload={reload} onOpen={edit} onNew={() => setView({ kind: 'new' })} />;
}
