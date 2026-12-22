// Ảnh chụp khổ 375×812 để chủ dự án duyệt (Kế hoạch v2 12.1 Q6). Chỉ chạy khi E2E_SCREENS=1:
//   $env:E2E_SCREENS=1; pnpm e2e screens.spec.ts --project=mobile
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { ROOT } from '../tools/lib/content';
import { E2E } from './accounts';
import { CHOOSE, STUDENT, firstAnswers, lastTask, login, pick, send } from './helpers';

const OUT = join(ROOT, 'Tài liệu', 'docs', 'Ảnh GĐ1');
test.skip(!process.env.E2E_SCREENS, 'Chỉ chụp khi E2E_SCREENS=1');

const shot = (page: Page, name: string) => page.screenshot({ path: join(OUT, `${name}.png`) });

test('chụp các màn GĐ1', async ({ page }) => {
  mkdirSync(OUT, { recursive: true });
  await page.goto(STUDENT);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await shot(page, '01-dang-nhap');
  await login(page, E2E.student.username, 'sai-mat-khau');
  await expect(page.getByText('Wrong username or password.')).toBeVisible();
  await shot(page, '02-dang-nhap-sai');
  await login(page, E2E.fresh.username, E2E.fresh.password);
  await expect(page.getByRole('heading', { name: 'New password' })).toBeVisible();
  await shot(page, '03-doi-mat-khau');
  await page.getByLabel('Temporary password').fill(E2E.fresh.password);
  await page.getByLabel('New password', { exact: true }).fill('ngan');
  await page.getByLabel('New password again').fill('ngan');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByText(/at least 8 characters/).last()).toBeVisible();
  await shot(page, '04-doi-mat-khau-loi');

  await page.context().clearCookies();
  await login(page, E2E.student.username, E2E.student.password);
  await expect(page.getByRole('textbox', { name: 'Ask your Coach…' })).toBeVisible();
  await shot(page, '05-chat');
  await page.getByRole('button', { name: 'Enter code' }).first().click();
  for (const k of ['1', '1', '3']) await page.locator('.g-keypad').getByRole('button', { name: k, exact: true }).click();
  await shot(page, '06-keypad');
  await page.locator('.g-keypad').getByRole('button', { name: 'Open' }).click();
  const d = CHOOSE.find((x) => x.code === '60113');
  if (!d) throw new Error('thiếu 60113');
  const task = lastTask(page);
  await expect(task.getByTestId('work-card')).toBeVisible();
  await shot(page, '07-card-lam-bai');
  const { answers } = firstAnswers(d);
  for (const [i, a] of answers.entries()) await pick(task.getByTestId('work-card'), d, i, a);
  await task.getByRole('button', { name: 'Submit' }).click();
  await expect(task.getByTestId('try-again-card')).toBeVisible();
  await shot(page, '08-try-again');
  const keys = (d.body.items ?? []).map((x) => x.key);
  for (let g = 0; g < 6 && !(await task.getByTestId('finish-card').isVisible()); g++) {
    const t = task.getByTestId('try-again-card');
    const n = Number(/Item (\d+)/.exec((await t.locator('.g-card__aside').textContent()) ?? '')?.[1]) - 1;
    await t.getByRole('button', { name: `${n + 1} ${keys[n]}`, exact: true }).click();
    await expect(t.getByText('✓ Correct')).toBeVisible();
    await expect(t.getByText('✓ Correct')).toBeHidden();
  }
  await task.getByRole('button', { name: 'See details' }).click();
  await shot(page, '09-card-ket-thuc');
  await send(page, '60121');
  await expect(lastTask(page).getByTestId('work-card')).toBeVisible();
  await shot(page, '10-ngan-hang');
  await send(page, '60123');
  await page.getByRole('button', { name: 'Switch' }).last().click();
  await expect(lastTask(page).getByTestId('listen-card')).toBeVisible();
  await shot(page, '11-bai-nghe');
});
