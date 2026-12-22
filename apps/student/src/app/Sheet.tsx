// Màn tiếng Việt phủ lên khung chat (Lớp học, Báo lỗi): nút quay lại nhận tiêu điểm khi mở, bài đang làm vẫn giữ bên dưới.
import { Icons } from '@gsec/ui';
import { useEffect, useRef, type ReactNode } from 'react';
import { UI } from './ui';

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => back.current?.focus(), []);
  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title} lang="vi">
      <header className="sheet__top">
        <button ref={back} type="button" className="g-btn g-btn--phone-main g-btn--round" aria-label={UI.back} title={UI.back} onClick={onClose}>
          <Icons.ChevronLeft size={20} aria-hidden="true" />
        </button>
        <h2>{title}</h2>
      </header>
      <div className="sheet__body">{children}</div>
    </div>
  );
}
