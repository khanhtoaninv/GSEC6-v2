// Câu báo kết quả thao tác, nổi ở góc dưới nên luôn trong tầm nhìn (Kế hoạch v2 12.7, D1.3). Báo thành công tự ẩn, báo lỗi ở lại tới khi đóng.
import { Button, IconButton, Icons } from '@gsec/ui';
import { useEffect, useRef } from 'react';

export type Msg = { kind: 'ok' | 'err'; text: string };
export const HIDE_MS = 6000;

export function Message({ msg, onClose, action }: { msg: Msg | null; onClose: () => void; action?: { text: string; onClick: () => void } | undefined }) {
  const hide = useRef(onClose);
  hide.current = onClose;
  useEffect(() => {
    if (msg?.kind !== 'ok') return undefined;
    const timer = setTimeout(() => hide.current(), HIDE_MS);
    return () => clearTimeout(timer);
  }, [msg]);
  // Vùng `status` luôn có mặt, chỉ đổi chữ bên trong: trình đọc màn hình mới đọc được câu vừa hiện.
  return (
    <div className="toasts" role="status">
      {msg && (
        <div className={`toast toast--${msg.kind}`}>
          <p>{msg.text}</p>
          {action && (
            <Button surface="desktop" tier="sm" onClick={action.onClick}>
              {action.text}
            </Button>
          )}
          <IconButton surface="desktop" tier="sm" variant="ghost" label="Đóng câu báo" onClick={onClose}>
            <Icons.X size={14} aria-hidden="true" />
          </IconButton>
        </div>
      )}
    </div>
  );
}
