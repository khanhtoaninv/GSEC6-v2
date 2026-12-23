// Trang Kho Task: danh sách, trình soạn một bài (`#/tasks/<id nội bộ>`), hoặc trang tạo bài mới (`#/tasks/new`).
import { useCallback, useState } from 'react';
import type { Api } from '../app/apiClient';
import type { Msg } from '../app/Message';
import type { Nav } from '../app/nav';
import { writeSort } from '../app/sort';
import { useLoad } from '../app/useLoad';
import type { LeaveGuard } from '../app/useUnsaved';
import { NewTask } from './editor/NewTask';
import { TaskEditor } from './editor/TaskEditor';
import { TaskList } from './TaskList';
import { filterRows, neighbours, readFilter, sortTasks, taskSort, writeFilter } from './library';

export function Tasks({ api, guard, nav }: { api: Api; guard: LeaveGuard; nav: Nav }) {
  const { data: lib, error, reload } = useLoad(useCallback(() => api.tasks(), [api]));
  /** Câu báo mang sang trình soạn của bài vừa tạo. */
  const [first, setFirst] = useState<{ id: string; msg: Msg } | null>(null);
  const filter = readFilter(nav.query);
  const sort = taskSort(nav.query);
  const rows = lib?.tasks ?? [];
  const at = nav.path[0];
  const back = () => nav.go([]);

  if (at === 'new') {
    return (
      <NewTask
        api={api}
        rows={rows}
        guard={guard}
        start={{ grade: Number(filter.grade) || 6, unit: Number(filter.unit) || 1 }}
        onBack={back}
        onCreated={(id, msg) => {
          reload();
          setFirst({ id, msg });
          nav.go([id], undefined, true);
        }}
      />
    );
  }
  if (at !== undefined) {
    const { before, after } = neighbours(
      sortTasks(filterRows(rows, filter), sort),
      rows.find((r) => r.id === at),
    );
    return <TaskEditor key={at} api={api} id={at} rows={rows} guard={guard} first={first?.id === at ? first.msg : null} before={before} after={after} onOpen={(id) => nav.go([id])} onBack={back} onChanged={reload} />;
  }
  return (
    <TaskList
      api={api}
      lib={lib}
      error={error}
      filter={filter}
      sort={sort}
      onFilter={(f) => nav.go([], { ...nav.query, ...writeFilter(f) }, true)}
      onSort={(s) => nav.go([], { ...nav.query, sort: writeSort(s) }, true)}
      onReload={reload}
      onOpen={(id) => nav.go([id])}
      onNew={() => nav.go(['new'])}
    />
  );
}
