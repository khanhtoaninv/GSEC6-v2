// Giữ chỗ cho bàn phím và trình đọc màn hình (Kế hoạch v2 12.7, D4.2): nút vừa bấm bị gỡ khỏi trang (mở một bài, xử lý xong một dòng)
// hay bị mờ đi (vừa lưu, vừa xuất bản) thì tiêu điểm về tiêu đề của phần đang mở, không rơi về đầu trang.
import { useEffect } from 'react';

export function useFocusKeep(): void {
  useEffect(() => {
    let last: Element | null = null;
    const onFocus = (e: FocusEvent) => {
      last = e.target instanceof Element ? e.target : null;
    };
    // Tiêu đề có thể tới sau (trang còn đang tải) nên thử lại ở lần đổi kế tiếp.
    const check = () => {
      if (!last || (last.isConnected && !last.matches(':disabled'))) return;
      const now = document.activeElement;
      if (now && now !== document.body && now !== last) return;
      const title = document.querySelector<HTMLElement>('.page section h2');
      if (!title) return;
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    };
    const watch = new MutationObserver(check);
    document.addEventListener('focusin', onFocus);
    watch.observe(document.body, { childList: true, subtree: true, attributeFilter: ['disabled'] });
    return () => {
      document.removeEventListener('focusin', onFocus);
      watch.disconnect();
    };
  }, []);
}
