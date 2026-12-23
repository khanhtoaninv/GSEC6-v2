// Console tối thiểu trên máy tính (Kế hoạch v2 12.1.3 mục 5): nút 36/28, tạo tài khoản, xuất bản, axe.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { E2E } from './accounts';
import { CONSOLE, STUDENT, answer, login, rowMenu } from './helpers';

async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(" | ")}`)).toEqual([]);
}

async function heights(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('.g-btn, .field input, .field select, .tab')]
      .filter((b) => b.getBoundingClientRect().height > 0)
      .map((b) => ({ h: Math.round(b.getBoundingClientRect().height), what: `${b.className} "${(b.textContent ?? '').trim().slice(0, 20)}"` })),
  );
}

test('Admin: tạo học sinh, học sinh đăng nhập bị buộc đổi mật khẩu; xuất bản / gỡ xuất bản; nút 36/28; axe', async ({ page, browser }) => {
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await expect(page.getByRole('heading', { name: /^Tài khoản \(/ })).toBeVisible();
  for (const b of await heights(page)) expect([36, 28]).toContain(b.h);
  await axe(page);

  await page.getByRole('button', { name: '+ Tài khoản' }).click();
  await page.getByRole('textbox', { name: 'Tên đăng nhập' }).fill('e2e-tao-moi');
  await page.getByLabel('Họ tên học sinh').fill('Học sinh mới');
  for (const b of await heights(page)) expect([36, 28]).toContain(b.h);
  await axe(page);
  await page.getByRole('button', { name: 'Tạo với mật khẩu tạm' }).click();
  const box = page.getByRole('dialog', { name: 'Đã tạo "e2e-tao-moi"' });
  const temp = await box.getByLabel('Mật khẩu tạm').inputValue();
  expect(temp).toHaveLength(10);
  await axe(page);
  // Chỉ đóng bằng nút: phím Esc không làm mất mật khẩu.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(box).toBeVisible();
  await answer(page, 'Đã chép, đóng');

  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const student = await ctx.newPage();
  await login(student, 'e2e-tao-moi', temp, STUDENT);
  await expect(student.getByRole('heading', { name: 'New password' })).toBeVisible();
  await ctx.close();

  await page.getByRole('button', { name: 'Kho Task' }).click();
  await expect(page.getByText(/Kho Task \(47 bài, 47 đã xuất bản\)/)).toBeVisible();
  await rowMenu(page, '60113', 'Gỡ xuất bản');
  await axe(page);
  await answer(page, 'Gỡ xuất bản');
  await expect(page.getByText('60113: đã gỡ xuất bản.')).toBeVisible();
  await rowMenu(page, '60113', 'Xuất bản');
  await expect(page.getByText('60113: đã xuất bản.')).toBeVisible();
  // Bản dev xuất bản được cả lời sửa AI nháp (Q3 của GĐ3); ở đây giả lập câu trả lời của staging để xem lời báo.
  await page.route('**/api/admin/tasks/*/publish', (r) => r.fulfill({ status: 409, json: { error: 'conflict', issues: ['Lời sửa còn là AI nháp, cần duyệt.'] } }));
  await rowMenu(page, '60115', 'Gỡ xuất bản');
  await answer(page, 'Gỡ xuất bản');
  await expect(page.getByText('60115: đã gỡ xuất bản.')).toBeVisible();
  await rowMenu(page, '60115', 'Xuất bản');
  await expect(page.getByText(/60115: Chưa xuất bản được/)).toBeVisible();
  // Trả 60115 về đã xuất bản: báo cáo Lesson 1 ở các spec sau đếm đủ mã.
  await page.unroute('**/api/admin/tasks/*/publish');
  await rowMenu(page, '60115', 'Xuất bản');
  await expect(page.getByText('60115: đã xuất bản.')).toBeVisible();
  for (const b of await heights(page)) expect([36, 28]).toContain(b.h);
  await axe(page);
});

test('địa chỉ: tải lại giữ đúng chỗ; Back, Forward; còn phần chưa lưu thì hỏi', async ({ page }) => {
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await page.getByRole('button', { name: 'Kho Task' }).click();
  await page.getByLabel('Tìm mã hoặc tên').fill('6011');
  await expect(page.getByRole('button', { name: 'Soạn 60121' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Tìm mã hoặc tên')).toHaveValue('6011');
  await page.getByRole('button', { name: 'Soạn 60113' }).click();
  const heading = page.getByRole('heading', { name: /^60113 ·/ });
  await expect(heading).toBeVisible();
  await page.reload();
  await expect(heading).toBeVisible();
  await page.getByRole('button', { name: /^Bài sau: 60114/ }).click();
  await expect(page.getByRole('heading', { name: /^60114 ·/ })).toBeVisible();
  await page.goBack();
  await expect(heading).toBeVisible();

  await page.locator('.editor__form').getByLabel('Tên bài').fill('Sửa dở');
  await page.goBack();
  await answer(page, 'Ở lại');
  await expect(page.locator('.editor__form').getByLabel('Tên bài')).toHaveValue('Sửa dở');
  await page.goBack();
  await answer(page, 'Bỏ thay đổi');
  await expect(page.getByLabel('Tìm mã hoặc tên')).toHaveValue('6011');
  await page.goForward();
  await expect(heading).toBeVisible();
});

test('làm nhiều bài một lượt; màn hẹp dùng được menu công cụ và danh sách thẻ', async ({ page }) => {
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await page.getByRole('button', { name: 'Kho Task' }).click();
  for (const code of ['60111', '60112']) await page.getByLabel(`Chọn ${code}`).check();
  await page.getByRole('button', { name: 'Gỡ xuất bản (2)' }).click();
  await answer(page, 'Gỡ 2 bài');
  await expect(page.getByText('Đã gỡ xuất bản 2/2 bài.')).toBeVisible();
  await page.getByLabel('Cần xử lý').check();
  await page.getByLabel('Chọn mọi bài đang thấy').check();
  await page.getByRole('button', { name: 'Xuất bản (2)', exact: true }).click();
  await answer(page, 'Xuất bản 2 bài');
  await expect(page.getByText('Đã xuất bản 2/2 bài.')).toBeVisible();

  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole('button', { name: 'Mở menu công cụ' }).click();
  await page.getByRole('menuitem', { name: 'Tài khoản' }).click();
  await expect(page.getByRole('heading', { name: /^Tài khoản \(/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await axe(page);
});
