// Địa chỉ của từng trang, từng bài và từng phần trong console: `#/tasks/<id nội bộ>?unit=1` (Kế hoạch v2 12.7, D3.1).
// Không đưa tên hay từ khóa tìm người dùng vào địa chỉ. Back và Forward cũng hỏi khi trang còn phần chưa lưu.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { LeaveGuard } from './useUnsaved';

export type Query = Readonly<Record<string, string>>;
export interface Place {
  page: string;
  path: readonly string[];
  query: Query;
}
/** Phần địa chỉ mà một trang được dùng. */
export interface Nav {
  path: readonly string[];
  query: Query;
  /** Bỏ `query` là giữ bộ lọc đang có. `replace`: không thêm bước cho nút Back (đổi phần, đổi bộ lọc). */
  go: (path: readonly string[], query?: Query, replace?: boolean) => void;
}

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

export function parsePlace(hash: string): Place {
  const [at = '', search = ''] = hash.replace(/^#\/?/, '').split('?');
  const [page = '', ...path] = at.split('/').filter(Boolean).map(decode);
  return { page, path, query: Object.fromEntries(new URLSearchParams(search)) };
}

export function formatPlace({ page, path, query }: Place): string {
  const search = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '')).toString();
  return `#/${[page, ...path].map(encodeURIComponent).join('/')}${search && `?${search}`}`;
}

/** Số thứ tự của bước đang đứng, ghi trong lịch sử để biết người dùng lùi hay tiến mấy bước. */
const stepNow = (): number | null => {
  const s = history.state as { step?: unknown } | null;
  return typeof s?.step === 'number' ? s.step : null;
};

export function usePlace(guard: LeaveGuard) {
  const [place, setPlace] = useState<Place>(() => parsePlace(location.hash));
  const step = useRef(0);
  useEffect(() => {
    step.current = stepNow() ?? 0;
    history.replaceState({ step: step.current }, '');
    /** `undo`: đang trả lại địa chỉ cũ để hỏi; `pass`: đã được đồng ý rời trang. */
    let mode: 'ask' | 'undo' | 'pass' = 'ask';
    const onPop = () => {
      if (mode === 'undo') {
        mode = 'ask';
        return;
      }
      // Gõ thẳng địa chỉ mới thì chưa có số: đó là bước ngay sau bước đang đứng.
      const to = stepNow() ?? step.current + 1;
      const delta = to - step.current;
      const may = mode === 'pass' || delta === 0 ? true : (guard.current?.() ?? true);
      mode = 'ask';
      if (may === true) {
        step.current = to;
        history.replaceState({ step: to }, '');
        setPlace(parsePlace(location.hash));
        return;
      }
      mode = 'undo';
      history.go(-delta);
      void Promise.resolve(may).then((yes) => {
        if (!yes) return;
        mode = 'pass';
        history.go(delta);
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [guard]);

  const open = useCallback((next: Place, replace = false) => {
    if (!replace) step.current += 1;
    history[replace ? 'replaceState' : 'pushState']({ step: step.current }, '', formatPlace(next));
    setPlace(next);
    if (!replace) window.scrollTo(0, 0);
  }, []);
  return { place, open };
}
