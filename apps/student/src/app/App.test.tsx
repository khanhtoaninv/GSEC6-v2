import { resolveChatTexts } from '@gsec/content';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Shell, statusText } from './App';

const t = resolveChatTexts();

describe('khung app học sinh', () => {
  it('dòng trạng thái theo tình trạng API, chữ lấy từ câu Coach chung', () => {
    expect(statusText({ kind: 'ok', env: 'dev' }, t)).toBe('Ready · enter a code');
    expect(statusText({ kind: 'down' }, t)).toBe(t['chat.offline']);
    expect(statusText({ kind: 'checking' }, t)).toBe('…');
  });
  it('hiện lời chào, hướng dẫn tiếng Việt, ô hỏi Coach và nút keypad 44px có nhãn', () => {
    const html = renderToStaticMarkup(<Shell state={{ kind: 'ok', env: 'dev' }} />);
    expect(html).toContain(t['chat.intro']);
    expect(html).toContain(t['chat.introVi']);
    expect(html).toContain('placeholder="Ask your Coach…"');
    expect(html).toContain('g-btn--phone-main');
    expect(html).toContain('aria-label="Enter code"');
  });
});
