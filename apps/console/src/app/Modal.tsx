// Hộp giữa màn hình, dùng chung cho mọi biểu mẫu ngắn và câu hỏi của console (Kế hoạch v2 12.7). Dựng trên `<dialog>` của trình duyệt:
// phần phía sau bị khóa, Esc là đóng, đóng xong tiêu điểm về đúng nút vừa bấm.
import { useEffect, useId, useRef, type ReactNode } from 'react';

/** Bỏ `onClose` khi hộp chỉ được đóng bằng nút bên trong. Phần tử có `data-first` nhận tiêu điểm đầu tiên. */
export function Modal({ title, onClose, children }: { title: string; onClose?: (() => void) | undefined; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  /** Đang tự gỡ hộp: sự kiện `close` lúc này không phải do người dùng. */
  const leaving = useRef(false);
  const id = useId();
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const before = document.activeElement;
    leaving.current = false;
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>('[data-first]')?.focus();
    return () => {
      leaving.current = true;
      el.close();
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);
  return (
    <dialog
      ref={box}
      className="modal"
      aria-labelledby={id}
      onCancel={(e) => {
        // Ô chọn tệp cũng phát `cancel`; chỉ nghe sự kiện của chính hộp.
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onClose?.();
      }}
      onClose={(e) => {
        // Trình duyệt có thể đóng thẳng khi bấm Esc hai lần liền, không hỏi `cancel`.
        if (e.target !== e.currentTarget || leaving.current || e.currentTarget.open) return;
        if (onClose) onClose();
        else e.currentTarget.showModal();
      }}
    >
      <h2 id={id}>{title}</h2>
      {children}
    </dialog>
  );
}
