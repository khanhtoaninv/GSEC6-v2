import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Shell, apiLine } from './App';

describe('khung console', () => {
  it('báo trạng thái máy chủ', () => {
    expect(apiLine({ kind: 'checking' })).toContain('Đang kiểm tra');
    expect(apiLine({ kind: 'ok', env: 'dev' })).toContain('môi trường dev');
    expect(apiLine({ kind: 'down' })).toContain('Chưa kết nối');
  });
  it('liệt kê đủ 14 Task Form', () => {
    const html = renderToStaticMarkup(<Shell state={{ kind: 'down' }} />);
    expect(html).toContain('Task Form đã khai báo (14)');
    expect(html).toContain('open.ask');
    expect(html).toContain('class="warn"');
  });
});
