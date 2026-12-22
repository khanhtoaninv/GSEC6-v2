// Tải lại trang giữa chừng (Spec 4.5): Coach hỏi làm tiếp, phần đã nộp còn nguyên, đáp án vẫn không lộ.
import { expect, test } from '@playwright/test';
import { E2E } from './accounts';
import { axe, CHOOSE, firstAnswers, lastTask, login, pick, secretsOf, send, sniff, STUDENT } from './helpers';

const doc = CHOOSE.find((d) => d.code === '60113');

test('60113: nộp lượt đầu, tải lại App, Keep going thì vào đúng bước sửa; Start again thì làm lại từ đầu', async ({ page }) => {
  if (!doc) throw new Error('thiếu 60113');
  await login(page, E2E.student.username, E2E.student.password, `${STUDENT}/?audio=fast`, true);
  await expect(page.getByRole('textbox', { name: 'Ask your Coach…' })).toBeVisible();
  // Mã khác trước để bài dở của ca kiểm thử trước (nếu có) bị bỏ.
  await send(page, '60114');
  await expect(lastTask(page).getByTestId('work-card')).toBeVisible();
  await send(page, '60113');
  await page.getByRole('button', { name: 'Switch' }).click();
  const work = lastTask(page).getByTestId('work-card');
  await expect(page.getByText('60114 · not finished')).toBeVisible();
  await expect(work).toBeVisible();
  const { answers } = firstAnswers(doc);
  for (const [i, a] of answers.entries()) await pick(work, doc, i, a);
  await work.getByRole('button', { name: 'Submit' }).click();
  const hint = await lastTask(page).getByTestId('try-again-card').locator('.g-hint__text').innerText();

  const bodies = sniff(page);
  await page.reload();
  await expect(page.getByText('Lần trước em làm dở 60113.', { exact: false })).toBeVisible();
  await axe(page);
  await page.getByRole('button', { name: 'Keep going' }).click();
  await expect(lastTask(page).getByTestId('first-try-card')).toBeVisible();
  await expect(lastTask(page).getByTestId('try-again-card').locator('.g-hint__text')).toHaveText(hint, { useInnerText: true });
  for (const s of secretsOf(doc)) for (const b of bodies) expect(b.text).not.toContain(s);

  await page.reload();
  await page.getByRole('button', { name: 'Start again' }).click();
  await expect(lastTask(page).getByTestId('work-card')).toBeVisible();
  // Chưa nộp gì ở lượt mới thì lần mở sau không hỏi.
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Ask your Coach…' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('button', { name: 'Keep going' })).toHaveCount(0);
});
