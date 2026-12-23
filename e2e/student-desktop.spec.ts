// App học sinh trên máy tính: khung tối đa 480px, mở được bài.
import { expect, test } from '@playwright/test';
import { E2E } from './accounts';
import { lastTask, login, send } from './helpers';

test('khung app học sinh giữ tối đa 480px trên máy tính và mở được bài', async ({ page }) => {
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, '60152');
  await expect(lastTask(page).getByTestId('work-card')).toBeVisible();
  const w = (await page.locator('.frame').boundingBox())?.width ?? 0;
  expect(w).toBeLessThanOrEqual(480);
  // Card thẳng mép trái với bóng thoại Coach.
  const bubble = await page.locator('.g-bubble--coach').last().boundingBox();
  const card = await lastTask(page).getByTestId('work-card').boundingBox();
  expect(Math.abs((card?.x ?? 0) - (bubble?.x ?? 99))).toBeLessThanOrEqual(1);
});

test('trên máy tính App nằm trong khung nổi; màn phủ khớp khung; trang không cuộn', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Điện thoại dùng cả màn hình, không có khung.');
  await login(page, E2E.student.username, E2E.student.password);
  const frame = page.locator('.frame');
  await expect(page.getByRole('textbox', { name: 'Ask your Coach…' })).toBeVisible();
  const box = await frame.boundingBox();
  const view = page.viewportSize();
  if (!box || !view) throw new Error('không đo được');
  expect(box.y).toBeGreaterThanOrEqual(24);
  expect(view.height - (box.y + box.height)).toBeGreaterThanOrEqual(23.5);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: /^Menu/ }).click();
  await page.getByRole('button', { name: 'Báo lỗi' }).click();
  const sheet = await page.locator('.sheet').boundingBox();
  for (const k of ['x', 'y', 'width', 'height'] as const) expect(Math.abs((sheet?.[k] ?? 0) - box[k])).toBeLessThanOrEqual(1);
});
