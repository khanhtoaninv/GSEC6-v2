// Khung cho ca kiểm: hộp hỏi dùng chung và địa chỉ giữ trong bộ nhớ, để dựng riêng từng trang mà không cần cả App.
import { fireEvent, screen, within } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { AskProvider } from './ask';
import type { Nav, Query } from './nav';

export function At({ start = [], children }: { start?: readonly string[]; children: (nav: Nav) => ReactNode }) {
  const [at, setAt] = useState<{ path: readonly string[]; query: Query }>({ path: start, query: {} });
  return <AskProvider>{children({ ...at, go: (path, query) => setAt((old) => ({ path, query: query ?? old.query })) })}</AskProvider>;
}

/** Bấm một nút trong hộp đang mở; `code`: gõ lại mã trước khi bấm. */
export async function answer(name: string, code?: string): Promise<void> {
  const box = within(await screen.findByRole('dialog'));
  if (code !== undefined) fireEvent.change(box.getByLabelText(/^Gõ lại/), { target: { value: code } });
  fireEvent.click(box.getByRole('button', { name }));
}

/** Mở menu của một nút rồi chọn một mục. */
export function choose(menu: string | RegExp, item: string): void {
  fireEvent.click(screen.getByRole('button', { name: menu }));
  fireEvent.click(screen.getByRole('menuitem', { name: item }));
}
