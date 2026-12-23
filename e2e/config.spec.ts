// Cấu hình và giám sát (Kế hoạch v2 12.4, phần 4D): Admin sửa Task Form và câu Coach, học sinh thấy đúng lúc xuất bản hoặc mở lại App;
// học sinh báo lỗi, Admin đọc ở Giám sát. Trả mọi thứ về mặc định ở cuối để spec khác không bị ảnh hưởng.
import { expect, test, type Page } from '@playwright/test';
import { FORM_DEFS } from '@gsec/content';
import { E2E } from './accounts';
import { ALLOWED, CONSOLE, STUDENT, answer, axe, buttonHeights, lastTask, login, send } from './helpers';

const heights = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.g-btn, .tab')].filter((b) => !b.closest('.preview__phone') && b.getBoundingClientRect().height > 0).map((b) => Math.round(b.getBoundingClientRect().height)),
  );
const SUBMIT = /^Nút gửi bài/;
const HELLO = /^Lời chào khi mở App/;

async function openForm(page: Page, name: string) {
  await page.getByRole('button', { name: 'Task Form', exact: true }).click();
  await page.getByRole('button', { name: `Sửa ${name}`, exact: true }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
}

test('Task Form: nháp chưa tới học sinh, xuất bản thì thấy, về mặc định', async ({ page, browser }) => {
  test.slow();
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  const hs = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
  await login(hs, E2E.student.username, E2E.student.password);
  const submitText = async () => ((await (await hs.request.get(`${STUDENT}/api/tasks/60113`)).json()) as { texts: Record<string, string> }).texts['common.submit'];

  await openForm(page, 'Chọn · ma trận');
  // Bài mẫu mặc định (60111) là bài nghe: nút gửi chỉ hiện sau lượt nghe, nên chọn bài không có phần nghe.
  await page.getByRole('combobox', { name: 'Bài để xem trước' }).selectOption({ label: '60113 · School things' });
  await page.getByText('Chung mọi dạng', { exact: true }).click();
  await page.getByLabel(SUBMIT).fill('Send my answers');
  await expect(page.locator('.preview__phone').getByRole('button', { name: 'Send my answers' })).toBeVisible();
  expect((await heights(page)).every((h) => h === 36 || h === 28)).toBe(true);
  await axe(page);
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByText(/Đã lưu nháp/)).toBeVisible();
  expect(await submitText()).toBe('Submit');
  await page.getByRole('button', { name: 'Xuất bản', exact: true }).click();
  await answer(page, 'Xuất bản');
  await expect(page.getByText(/^Đã xuất bản/)).toBeVisible();
  expect(await submitText()).toBe('Send my answers');
  await send(hs, '60113');
  await expect(lastTask(hs).getByRole('button', { name: 'Send my answers' })).toBeVisible();

  await page.getByRole('button', { name: /^Về mặc định: Nút gửi bài/ }).click();
  await page.getByRole('button', { name: 'Xuất bản', exact: true }).click();
  await answer(page, 'Xuất bản');
  await expect.poll(submitText).toBe('Submit');
  await hs.context().close();
});

test('mở đủ 14 Task Form; tham số, cấu trúc, mã đang dùng, nội dung phụ; axe', async ({ page }) => {
  test.slow();
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  for (const def of FORM_DEFS) {
    await openForm(page, def.name);
    await expect(page.locator('.preview__phone > *').nth(1)).toBeVisible();
    for (const tab of ['Tham số', 'Cấu trúc', 'Mã đang dùng']) await page.getByRole('button', { name: tab, exact: true }).click();
    await axe(page);
    await page.getByRole('button', { name: '← Task Form' }).click();
  }
  await page.getByRole('button', { name: 'Nội dung phụ' }).click();
  await page.getByText(/^60146 ·/).click();
  await expect(page.getByRole('columnheader', { name: 'Câu trả lời của Coach' }).first()).toBeVisible();
  await axe(page);
  await page.getByRole('button', { name: 'Soạn 60146' }).click();
  await expect(page.getByRole('heading', { name: /^60146 ·/ })).toBeVisible();
});

test('Cấu hình: câu Coach tới học sinh khi mở lại App; các phần đạt axe', async ({ page, browser }) => {
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await page.getByRole('button', { name: 'Cấu hình' }).click();
  await expect(page.getByText('Nguồn dịch vụ', { exact: true })).toBeVisible();
  await axe(page);
  await page.getByRole('button', { name: 'Tin Zalo' }).click();
  await axe(page);
  await page.getByRole('button', { name: 'Câu Coach chung' }).click();
  await page.getByText(/^Chào \(/).click();
  await page.getByLabel(HELLO).fill('Welcome back, {name}!');
  await page.getByRole('button', { name: 'Lưu câu Coach' }).click();
  await expect(page.getByText(/^Đã lưu\. Học sinh/)).toBeVisible();
  expect((await heights(page)).every((h) => h === 36 || h === 28)).toBe(true);
  await axe(page);

  const hs = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
  await login(hs, E2E.student.username, E2E.student.password);
  await expect(hs.getByText(`Welcome back, ${E2E.student.fullName}!`)).toBeVisible();
  await hs.context().close();

  await page.getByRole('button', { name: /^Về mặc định: Lời chào/ }).click();
  await page.getByRole('button', { name: 'Lưu câu Coach' }).click();
  await expect(page.getByRole('button', { name: 'Lưu câu Coach' })).toBeDisabled();
});

test('học sinh báo lỗi kèm mã đang mở; Admin đọc và đánh dấu xử lý', async ({ page, browser }) => {
  const hs = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
  await login(hs, E2E.student.username, E2E.student.password);
  await send(hs, '60121');
  await expect(lastTask(hs).getByTestId('work-card')).toBeVisible();
  await hs.getByRole('button', { name: /^Menu/ }).click();
  await hs.getByRole('button', { name: 'Báo lỗi' }).click();
  const sheet = hs.getByRole('dialog', { name: 'Báo lỗi' });
  await expect(sheet.getByText('Bài đang mở: 60121')).toBeVisible();
  await sheet.getByRole('textbox').fill('E2E: chữ bị che');
  for (const b of await buttonHeights(hs)) expect(ALLOWED, b.what).toContain(b.h);
  await axe(hs);
  await sheet.getByRole('button', { name: 'Gửi', exact: true }).click();
  await expect(sheet.getByText(/Đã gửi, cảm ơn em/)).toBeVisible();
  await sheet.getByRole('button', { name: 'Về Coach' }).click();
  await expect(lastTask(hs).getByTestId('work-card')).toBeVisible();
  await hs.context().close();

  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await page.getByRole('button', { name: 'Giám sát' }).click();
  const row = page.getByRole('row').filter({ hasText: 'E2E: chữ bị che' });
  await expect(row).toContainText('60121');
  await axe(page);
  await row.getByRole('button', { name: /^Đánh dấu đã xử lý/ }).click();
  await expect(page.getByText('Đã đánh dấu xử lý.')).toBeVisible();
  await expect(row).toHaveCount(0);
  for (const tab of ['Tin Zalo', 'AI và giọng nói', 'Ghi âm', 'Nhật ký thao tác']) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    await expect(page.getByText('Đang tải…')).toHaveCount(0);
    await axe(page);
  }
});
