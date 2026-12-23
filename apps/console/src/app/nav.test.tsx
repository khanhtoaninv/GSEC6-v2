// @vitest-environment happy-dom
// Địa chỉ của console (Kế hoạch v2 12.7, D3.1): đọc, ghi, tải lại đúng chỗ, Back và Forward hỏi khi còn phần chưa lưu.
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatPlace, parsePlace, usePlace, type Place } from './nav';
import type { MayLeave } from './useUnsaved';

beforeEach(() => {
  window.scrollTo = vi.fn();
  history.replaceState(null, '', '/');
});
afterEach(cleanup);

describe('đọc và ghi địa chỉ', () => {
  it('trang, đường dẫn, bộ lọc; bộ lọc trống thì bỏ', () => {
    const place: Place = { page: 'tasks', path: ['a b/c'], query: { unit: '1', q: '' } };
    expect(formatPlace(place)).toBe('#/tasks/a%20b%2Fc?unit=1');
    expect(parsePlace(formatPlace(place))).toEqual({ page: 'tasks', path: ['a b/c'], query: { unit: '1' } });
    expect(parsePlace('')).toEqual({ page: '', path: [], query: {} });
    expect(parsePlace('#/tasks/%zz').path).toEqual(['%zz']);
  });
});

describe('Back và Forward', () => {
  let open: ReturnType<typeof usePlace>['open'];
  function Probe({ may }: { may: { current: MayLeave } }) {
    const guard = useRef<MayLeave | null>(() => may.current());
    const at = usePlace(guard);
    open = at.open;
    return <p>đang ở {[at.place.page, ...at.place.path].join('/')}</p>;
  }
  const go = (page: string, ...path: string[]) => act(() => open({ page, path, query: {} }));

  it('mở lại đúng chỗ theo địa chỉ; lùi về trang trước', async () => {
    history.replaceState(null, '', '#/tasks/t1');
    render(<Probe may={{ current: () => true }} />);
    expect(screen.getByText('đang ở tasks/t1')).toBeTruthy();
    go('forms');
    expect(location.hash).toBe('#/forms');
    act(() => history.back());
    await screen.findByText('đang ở tasks/t1');
  });

  it('còn phần chưa lưu: chọn ở lại thì giữ trang và địa chỉ; đồng ý thì rời', async () => {
    const may = { current: (() => true) as MayLeave };
    render(<Probe may={may} />);
    go('tasks');
    go('tasks', 't1');
    may.current = vi.fn(() => Promise.resolve(false));
    act(() => history.back());
    await waitFor(() => expect(may.current).toHaveBeenCalledOnce());
    await waitFor(() => expect(location.hash).toBe('#/tasks/t1'));
    expect(screen.getByText('đang ở tasks/t1')).toBeTruthy();
    may.current = () => Promise.resolve(true);
    act(() => history.back());
    await screen.findByText('đang ở tasks');
    expect(location.hash).toBe('#/tasks');
  });
});
