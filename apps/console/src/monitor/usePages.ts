// Danh sách tải theo trang của màn Giám sát: đổi bộ lọc thì tải lại từ đầu, "Xem thêm" nối trang sau.
import type { MonitorPage } from '@gsec/content/private';
import { useCallback, useEffect, useRef, useState } from 'react';
import { errorText } from '../app/ui';

/** `load` phải cố định qua `useCallback`; đổi `load` là đổi bộ lọc. */
export function usePages<T>(load: (before: string | null) => Promise<MonitorPage<T>>) {
  const [page, setPage] = useState<MonitorPage<T> | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Lần tải mới nhất; câu trả lời của lần cũ thì bỏ. */
  const turn = useRef(0);
  const fetchPage = useCallback(
    (before: string | null) => {
      turn.current += 1;
      const mine = turn.current;
      load(before)
        .then((p) => {
          if (mine !== turn.current) return;
          setError(null);
          setPage((old) => ({ rows: before && old ? [...old.rows, ...p.rows] : p.rows, next: p.next }));
        })
        .catch((e: unknown) => {
          if (mine === turn.current) setError(errorText(e));
        });
    },
    [load],
  );
  const reload = useCallback(() => fetchPage(null), [fetchPage]);
  useEffect(() => {
    setPage(null);
    reload();
    return () => {
      turn.current += 1;
    };
  }, [reload]);
  const next = page?.next ?? null;
  return { rows: page?.rows ?? null, error, reload, more: next ? () => fetchPage(next) : null };
}
