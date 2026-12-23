// @vitest-environment happy-dom
// Bộ phận dùng chung của console: menu, hộp hỏi, câu báo nổi, sắp xếp.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Menu } from './Menu';
import { HIDE_MS, Message } from './Message';
import { AskProvider, useAsk, type Question } from './ask';
import { SortTh, readSort, sortBy, writeSort } from './sort';
import { answer } from './testing';
import { useFocusKeep } from './useFocusKeep';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('menu', () => {
  it('mũi tên đi vòng, Esc đóng và trả tiêu điểm, chọn mục thì đóng', () => {
    const lock = vi.fn();
    render(<Menu label="Thao tác khác" items={[{ text: 'Sửa', onSelect: vi.fn() }, { text: 'Khóa', onSelect: lock, danger: true }]} />);
    const trigger = screen.getByRole('button', { name: 'Thao tác khác' });
    const focused = () => document.activeElement?.textContent;
    fireEvent.click(trigger);
    expect(focused()).toBe('Sửa');
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowUp' });
    expect(focused()).toBe('Khóa');
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' });
    expect(focused()).toBe('Sửa');
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Khóa' }));
    expect(lock).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).toBeNull();
  });
});

describe('hộp hỏi', () => {
  const seen = vi.fn();
  function Asker({ q }: { q: Question }) {
    const ask = useAsk();
    return (
      <button type="button" onClick={() => void ask(q).then(seen)}>
        Hỏi
      </button>
    );
  }
  const setup = (q: Question) => {
    seen.mockClear();
    render(
      <AskProvider>
        <Asker q={q} />
      </AskProvider>,
    );
    const button = screen.getByRole('button', { name: 'Hỏi' });
    button.focus();
    fireEvent.click(button);
    return button;
  };

  it('tiêu điểm đầu ở nút an toàn; Esc là không làm và trả tiêu điểm', async () => {
    const button = setup({ title: 'Khóa?', yes: 'Khóa', danger: true });
    expect(document.activeElement?.textContent).toBe('Giữ nguyên');
    fireEvent(screen.getByRole('dialog', { name: 'Khóa?' }), new Event('cancel', { cancelable: true }));
    await waitFor(() => expect(seen).toHaveBeenCalledWith(false));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it('việc không khôi phục được: gõ đúng mã mới bấm được', async () => {
    setup({ title: 'Xóa?', yes: 'Xóa hẳn', code: '60113' });
    await answer('Xóa hẳn', '6011');
    expect(seen).not.toHaveBeenCalled();
    await answer('Xóa hẳn', '60113');
    await waitFor(() => expect(seen).toHaveBeenCalledWith(true));
  });
});

describe('câu báo', () => {
  it('báo thành công tự ẩn, báo lỗi ở lại và có nút làm tiếp', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const again = vi.fn();
    const { rerender } = render(<Message msg={{ kind: 'ok', text: 'Đã lưu.' }} onClose={onClose} />);
    act(() => void vi.advanceTimersByTime(HIDE_MS));
    expect(onClose).toHaveBeenCalledOnce();
    rerender(<Message msg={{ kind: 'err', text: 'Chưa lưu được.' }} onClose={onClose} action={{ text: 'Tải lại', onClick: again }} />);
    act(() => void vi.advanceTimersByTime(HIDE_MS * 2));
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
    expect(again).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng câu báo' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('sắp xếp', () => {
  const KEYS = ['code', 'title'] as const;
  it('đọc, ghi, xếp theo tiếng Việt và theo số', () => {
    expect(readSort('-title', KEYS, 'code')).toEqual({ by: 'title', desc: true });
    expect(readSort('lạ', KEYS, 'code')).toEqual({ by: 'code', desc: false });
    expect(writeSort({ by: 'title', desc: true })).toBe('-title');
    const text = (s: string) => s;
    expect(sortBy(['Đạt', 'Dung', 'An'], { by: 'title', desc: false }, text)).toEqual(['An', 'Dung', 'Đạt']);
    expect(sortBy(['Unit 2', 'Unit 10'], { by: 'title', desc: true }, text)).toEqual(['Unit 10', 'Unit 2']);
  });
  it('bấm lại cột đang xếp thì đảo chiều', () => {
    const onSort = vi.fn();
    render(
      <table>
        <thead>
          <tr>
            <SortTh label="Mã" by="code" sort={{ by: 'code', desc: false }} onSort={onSort} />
            <SortTh label="Tên" by="title" sort={{ by: 'code', desc: false }} onSort={onSort} />
          </tr>
        </thead>
      </table>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Mã' }));
    expect(onSort).toHaveBeenLastCalledWith({ by: 'code', desc: true });
    fireEvent.click(screen.getByRole('button', { name: 'Tên' }));
    expect(onSort).toHaveBeenLastCalledWith({ by: 'title', desc: false });
  });
});

describe('giữ tiêu điểm', () => {
  function Page({ stage }: { stage: 'list' | 'busy' | 'open' }) {
    useFocusKeep();
    return (
      <div className="page">
        <button type="button">Ngoài</button>
        <section>
          <h2>{stage === 'open' ? 'Bài 60113' : 'Kho Task'}</h2>
          {stage !== 'open' && (
            <button type="button" disabled={stage === 'busy'}>
              Soạn
            </button>
          )}
        </section>
      </div>
    );
  }
  it('nút đang có tiêu điểm bị gỡ hoặc bị mờ thì về tiêu đề; tiêu điểm ở chỗ khác thì giữ nguyên', async () => {
    for (const stage of ['open', 'busy'] as const) {
      const view = render(<Page stage="list" />);
      act(() => screen.getByRole('button', { name: 'Soạn' }).focus());
      view.rerender(<Page stage={stage} />);
      await waitFor(() => expect(document.activeElement?.tagName).toBe('H2'));
      view.unmount();
    }
    const view = render(<Page stage="list" />);
    act(() => screen.getByRole('button', { name: 'Ngoài' }).focus());
    view.rerender(<Page stage="open" />);
    await act(() => Promise.resolve());
    expect(document.activeElement?.textContent).toBe('Ngoài');
  });
});
