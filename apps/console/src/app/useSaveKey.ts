// Ctrl/Cmd + S lưu nháp ở trình soạn. Trình duyệt không mở hộp "Lưu trang" kể cả khi chưa có gì để lưu.
import { useEffect, useRef } from 'react';

/** `save` là null khi chưa lưu được. */
export function useSaveKey(save: (() => void) | null): void {
  const latest = useRef(save);
  latest.current = save;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 's') return;
      e.preventDefault();
      // Đang mở hộp hỏi thì phím tắt không chạy ngầm phía sau.
      if (!document.querySelector('dialog[open]')) latest.current?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
