// Console tối thiểu trên máy tính (Kế hoạch v2 12.1.3 mục 5): nút 36/28, tạo tài khoản, xuất bản, axe.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { E2E } from './accounts';
import { CONSOLE, STUDENT, login } from './helpers';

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
  await expect(page.getByRole('heading', { name: 'Tạo tài khoản' })).toBeVisible();
  for (const b of await heights(page)) expect([36, 28]).toContain(b.h);
  await axe(page);

  await page.getByLabel('Tên đăng nhập', { exact: true }).fill('e2e-tao-moi');
  await page.getByLabel('Họ tên học sinh').fill('Học sinh mới');
  await page.getByRole('button', { name: 'Tạo với mật khẩu tạm' }).click();
  const notice = page.locator('.notice');
  await expect(notice).toContainText('Đã tạo "e2e-tao-moi"');
  const temp = /: ([a-z0-9]+)$/.exec((await notice.textContent()) ?? '')?.[1] as string;
  expect(temp).toHaveLength(10);

  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const student = await ctx.newPage();
  await login(student, 'e2e-tao-moi', temp, STUDENT);
  await expect(student.getByRole('heading', { name: 'New password' })).toBeVisible();
  await ctx.close();

  await page.getByRole('button', { name: 'Kho Task' }).click();
  await expect(page.getByText(/Kho Task \(47 bài, 47 đã xuất bản\)/)).toBeVisible();
  page.on('dialog', (d) => void d.accept());
  const row = page.getByRole('row').filter({ hasText: '60113' });
  await row.getByRole('button', { name: 'Gỡ xuất bản', exact: true }).click();
  await expect(page.getByText('60113: đã gỡ xuất bản.')).toBeVisible();
  await row.getByRole('button', { name: 'Xuất bản', exact: true }).click();
  await expect(page.getByText('60113: đã xuất bản.')).toBeVisible();
  // Bản dev xuất bản được cả lời sửa AI nháp (Q3 của GĐ3); ở đây giả lập câu trả lời của staging để xem lời báo.
  await page.route('**/api/admin/tasks/*/publish', (r) => r.fulfill({ status: 409, json: { error: 'conflict', issues: ['Lời sửa còn là AI nháp, cần duyệt.'] } }));
  const draft = page.getByRole('row').filter({ hasText: '60115' });
  await draft.getByRole('button', { name: 'Gỡ xuất bản', exact: true }).click();
  await expect(page.getByText('60115: đã gỡ xuất bản.')).toBeVisible();
  await draft.getByRole('button', { name: 'Xuất bản', exact: true }).click();
  await expect(page.getByText(/60115: Chưa xuất bản được/)).toBeVisible();
  // Trả 60115 về đã xuất bản: báo cáo Lesson 1 ở các spec sau đếm đủ mã.
  await page.unroute('**/api/admin/tasks/*/publish');
  await draft.getByRole('button', { name: 'Xuất bản', exact: true }).click();
  await expect(page.getByText('60115: đã xuất bản.')).toBeVisible();
  for (const b of await heights(page)) expect([36, 28]).toContain(b.h);
  await axe(page);
});
