// Hỏi trước khi bỏ phần chưa lưu: đóng thẻ trình duyệt (hộp của trình duyệt), đổi trang trong console, Back, Forward, hoặc nút quay lại.
import { useCallback, useEffect, type RefObject } from 'react';
import { useAsk } from './ask';

/** `true`: rời được ngay. Còn phần chưa lưu thì là câu trả lời của người dùng, có sau khi hỏi. */
export type MayLeave = () => true | Promise<boolean>;
/** Trang đang mở đặt hàm hỏi vào đây. */
export type LeaveGuard = RefObject<MayLeave | null>;

export function useUnsaved(dirty: boolean, guard: LeaveGuard): MayLeave {
  const ask = useAsk();
  const mayLeave = useCallback<MayLeave>(() => !dirty || ask({ title: 'Bỏ các thay đổi chưa lưu?', text: 'Phần vừa sửa ở trang này sẽ mất.', yes: 'Bỏ thay đổi', no: 'Ở lại', danger: true }), [dirty, ask]);
  useEffect(() => {
    guard.current = mayLeave;
    return () => {
      guard.current = null;
    };
  }, [mayLeave, guard]);
  useEffect(() => {
    if (!dirty) return undefined;
    const stop = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', stop);
    return () => window.removeEventListener('beforeunload', stop);
  }, [dirty]);
  return mayLeave;
}
