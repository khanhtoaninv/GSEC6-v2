// Bộ neo cuộn chung (Spec 4.2): mép dưới tin/card mới nhất luôn cách ô nhập 26px.
import { useEffect, useRef, type RefObject } from 'react';

/** Khoảng còn lại tới đáy (px) mà vẫn coi như học sinh đang ở đáy. */
export const PIN_SLACK = 24;

export interface AnchorState {
  /** Học sinh đang ở đáy (chưa cuộn lên đọc). */
  pinned: boolean;
}

export interface ScrollBox {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

export function atBottom(el: ScrollBox, slack = PIN_SLACK): boolean {
  return el.scrollHeight - el.clientHeight - el.scrollTop <= slack;
}

/**
 * Vị trí cuộn mới sau khi nội dung đổi chiều cao:
 * - phần tử cuối vừa xuất hiện và cao hơn khung: đưa đỉnh của nó lên đầu khung, thôi neo đáy;
 * - học sinh đã cuộn lên đọc: giữ nguyên;
 * - còn lại: dính đáy (padding đáy của nội dung tạo khoảng 26px).
 */
export function nextScroll(
  el: ScrollBox,
  pinned: boolean,
  last: { top: number; height: number; isNew: boolean } | null,
  gap: number,
): { top: number; pinned: boolean } | null {
  if (last?.isNew && last.height > el.clientHeight - gap) return { top: Math.max(0, last.top), pinned: false };
  if (!pinned) return null;
  return { top: Math.max(0, el.scrollHeight - el.clientHeight), pinned: true };
}

/**
 * Độ dịch để ô chữ đang gõ không bị đẩy ra ngoài khung sau khi dính đáy (card cao, bàn phím ảo vừa mở).
 * Số âm = cuộn lên; 0 = ô đã nằm trong khung.
 */
export function revealOffset(box: { top: number; bottom: number }, field: { top: number; bottom: number }, margin = 12): number {
  if (field.top < box.top + margin) return field.top - box.top - margin;
  if (field.bottom > box.bottom - margin) return field.bottom - box.bottom + margin;
  return 0;
}

/**
 * Gắn bộ neo vào vùng cuộn `scroller` (position: relative) và vùng nội dung `content`
 * (ResizeObserver, cuộn tức thì, không cuộn mượt khi bù).
 * Trả về `pinToBottom()` để gọi khi học sinh tự thêm tin (luôn kéo về đáy).
 */
export function useChatAnchor(scroller: RefObject<HTMLElement | null>, content: RefObject<HTMLElement | null>, gap = 26) {
  const state = useRef<AnchorState>({ pinned: true });
  /** Vị trí cuộn lúc học sinh thao tác: sự kiện cuộn đến muộn ở đúng vị trí này không làm thôi neo. */
  const tappedAt = useRef<number | null>(null);
  const lastChild = useRef<Element | null>(null);
  /** Chiều cao khung và nội dung ở lần bù gần nhất. */
  const seen = useRef({ frame: 0, content: 0 });

  useEffect(() => {
    const sc = scroller.current;
    const ct = content.current;
    if (!sc || !ct) return;
    const apply = () => {
      const shrunk = sc.clientHeight < seen.current.frame;
      seen.current = { frame: sc.clientHeight, content: ct.offsetHeight };
      const last = ct.lastElementChild as HTMLElement | null;
      const isNew = last !== lastChild.current;
      lastChild.current = last;
      const r = nextScroll(sc, state.current.pinned, last ? { top: last.offsetTop - 8, height: last.offsetHeight, isNew } : null, gap);
      if (r) {
        state.current.pinned = r.pinned;
        sc.scrollTo({ top: r.top, behavior: 'instant' });
      } else if (!shrunk) return;
      // Vừa dính đáy, hoặc khung vừa thấp lại (bàn phím ảo mở) dù học sinh đã cuộn lên: ô đang gõ phải thấy được.
      const field = document.activeElement;
      if (!(field instanceof HTMLInputElement) || !ct.contains(field)) return;
      const by = revealOffset(sc.getBoundingClientRect(), field.getBoundingClientRect());
      if (by) sc.scrollBy({ top: by, behavior: 'instant' });
    };
    const onScroll = () => {
      // Nội dung hay khung vừa đổi cỡ mà chưa bù (sự kiện cuộn chạy trước ResizeObserver): không phải học sinh cuộn.
      if (sc.clientHeight !== seen.current.frame || ct.offsetHeight !== seen.current.content) return;
      if (sc.scrollTop === tappedAt.current) return;
      tappedAt.current = null;
      state.current.pinned = atBottom(sc);
    };
    const ro = new ResizeObserver(apply);
    ro.observe(ct);
    ro.observe(sc);
    sc.addEventListener('scroll', onScroll, { passive: true });
    apply();
    return () => {
      ro.disconnect();
      sc.removeEventListener('scroll', onScroll);
    };
  }, [scroller, content, gap]);

  return {
    pinToBottom: () => {
      tappedAt.current = scroller.current?.scrollTop ?? null;
      state.current.pinned = true;
    },
  };
}
