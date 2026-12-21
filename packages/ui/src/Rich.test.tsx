import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Rich, richSegments } from './Rich';

describe('Rich', () => {
  it('chỉ đậm phần trong <b>', () => {
    expect(richSegments('I can\'t find <b>60199</b>.')).toEqual([
      { bold: false, text: "I can't find " },
      { bold: true, text: '60199' },
      { bold: false, text: '.' },
    ]);
  });
  it('thẻ khác hiện thành chữ, không thành HTML', () => {
    const html = renderToStaticMarkup(<Rich text={'<b>a</b><script>x</script><img src=x onerror=y>'} />);
    expect(html).toBe('<b>a</b>&lt;script&gt;x&lt;/script&gt;&lt;img src=x onerror=y&gt;');
  });
});
