import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button, IconButton, buttonClass } from './Button';
import { BUTTON_HEIGHTS, COLORS, buttonHeight, cssVar } from './tokens';

const tokensCss = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8');
const buttonsCss = readFileSync(join(import.meta.dirname, 'buttons.css'), 'utf8');

describe('token', () => {
  it('mọi màu trong tokens.ts có đúng biến và giá trị trong tokens.css', () => {
    for (const [name, value] of Object.entries(COLORS)) {
      expect(tokensCss).toContain(`${cssVar(name as keyof typeof COLORS)}: ${value};`);
    }
  });
  it('màu thương hiệu là #8B0450 (Spec 5.1)', () => {
    expect(COLORS.brand).toBe('#8B0450');
  });
  it('cỡ nút đúng ba bậc điện thoại và hai bậc máy tính (Spec 5.2)', () => {
    expect(BUTTON_HEIGHTS).toEqual({
      phone: { main: 44, secondary: 32, record: 64 },
      desktop: { main: 36, sm: 28 },
    });
    expect(buttonHeight('phone', 'record')).toBe(64);
    expect(buttonHeight('desktop', 'sm')).toBe(28);
  });
  it('tokens.css khai báo chiều cao khớp bảng bậc', () => {
    for (const [surface, tiers] of Object.entries(BUTTON_HEIGHTS)) {
      for (const [tier, h] of Object.entries(tiers)) {
        expect(tokensCss).toContain(`--g-h-${surface}-${tier}: ${h}px;`);
        expect(buttonsCss).toContain(`.g-btn--${surface}-${tier}`);
      }
    }
  });
  it('buttons.css không ghi màu cứng, chỉ dùng biến', () => {
    expect(buttonsCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
});

describe('Button', () => {
  it('ghép lớp theo bề mặt, bậc, vai trò', () => {
    expect(buttonClass('phone', 'main')).toBe('g-btn g-btn--phone-main');
    expect(buttonClass('desktop', 'sm', 'danger')).toBe('g-btn g-btn--desktop-sm g-btn--danger');
    expect(buttonClass('phone', 'record', 'normal', true)).toBe('g-btn g-btn--phone-record g-btn--round');
  });
  it('mặc định type="button" để không vô tình nộp form', () => {
    const html = renderToStaticMarkup(
      <Button surface="phone" tier="main">
        Submit
      </Button>,
    );
    expect(html).toBe('<button type="button" class="g-btn g-btn--phone-main">Submit</button>');
  });
  it('nút chính máy tính màu tím', () => {
    const html = renderToStaticMarkup(
      <Button surface="desktop" tier="main" variant="pri" type="submit">
        Lưu
      </Button>,
    );
    expect(html).toContain('g-btn--pri');
    expect(html).toContain('type="submit"');
  });
  it('nút icon luôn có aria-label và tròn', () => {
    const html = renderToStaticMarkup(
      <IconButton surface="phone" tier="secondary" label="Listen">
        ♪
      </IconButton>,
    );
    expect(html).toContain('aria-label="Listen"');
    expect(html).toContain('g-btn--round');
  });
});
