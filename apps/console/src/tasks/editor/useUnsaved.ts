// Hỏi trước khi bỏ phần chưa lưu: đóng thẻ trình duyệt, đổi trang trong console, hoặc bấm quay lại.
import { useCallback, useEffect, type RefObject } from 'react';

/** Trang đang mở đặt hàm hỏi vào đây; trả false là ở lại. */
export type LeaveGuard = RefObject<(() => boolean) | null>;

export function useUnsaved(dirty: boolean, guard: LeaveGuard): () => boolean {
  const ask = useCallback(() => !dirty || window.confirm('Bỏ các thay đổi chưa lưu?'), [dirty]);
  useEffect(() => {
    guard.current = ask;
    return () => {
      guard.current = null;
    };
  }, [ask, guard]);
  useEffect(() => {
    if (!dirty) return undefined;
    const stop = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', stop);
    return () => window.removeEventListener('beforeunload', stop);
  }, [dirty]);
  return ask;
}
