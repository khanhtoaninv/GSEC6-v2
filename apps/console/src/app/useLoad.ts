// Tải dữ liệu một trang: bỏ câu trả lời cũ khi đã đổi bộ chọn, giữ dữ liệu đang hiện trong lúc tải lại.
import { useCallback, useEffect, useState } from 'react';
import { errorText } from './ui';

export interface Loaded<T> {
  data: T | null;
  error: string | null;
  reload: () => void;
}

/** `load` phải cố định qua `useCallback`; đổi `load` là tải lại. */
export function useLoad<T>(load: () => Promise<T>): Loaded<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    load()
      .then((d) => {
        if (!live) return;
        setData(d);
        setError(null);
      })
      .catch((e: unknown) => {
        if (live) setError(errorText(e));
      });
    return () => {
      live = false;
    };
  }, [load, round]);
  const reload = useCallback(() => setRound((n) => n + 1), []);
  return { data, error, reload };
}
