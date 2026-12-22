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
});
