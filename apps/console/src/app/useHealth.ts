// Trạng thái API khi mở app.
import { useEffect, useState } from 'react';
import { getHealth } from './apiClient';

export type ApiState = { kind: 'checking' } | { kind: 'ok'; env: string } | { kind: 'down' };

/** Hỏi trạng thái API một lần khi mở app. */
export function useHealth(): ApiState {
  const [state, setState] = useState<ApiState>({ kind: 'checking' });
  useEffect(() => {
    const ctrl = new AbortController();
    getHealth(ctrl.signal)
      .then((h) => setState(h.ok ? { kind: 'ok', env: h.env } : { kind: 'down' }))
      .catch(() => {
        if (!ctrl.signal.aborted) setState({ kind: 'down' });
      });
    return () => ctrl.abort();
  }, []);
  return state;
}
