// Phép đo giao diện trên khổ 375×812 (Kế hoạch v2 12.1.3 mục 2; Spec 4.2, 5.2, 5.3) và axe (WCAG 2.1 AA).
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { E2E } from '../accounts';
import { CHOOSE, STUDENT, firstAnswers, gapToComposer, lastTask, listenThrough, login, pick, send } from '../helpers';

/** Mọi nút đang hiện phải đúng một bậc: 44 chính, 32 phụ, 34 chip chat, 30 chip Lesson, 64 ghi âm. */
async function buttonHeights(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('button, [role=button], input:not([type=hidden]):not([type=range])')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !b.closest('.g-word, .g-mark') && !b.classList.contains('g-word') && !b.classList.contains('g-mark');
      })
      .map((b) => ({ h: Math.round(b.getBoundingClientRect().height), what: `${b.tagName}.${b.className} "${(b.textContent ?? '').trim().slice(0, 20)}"` })),
  );
}

const ALLOWED = new Set([44, 32, 34, 30, 64]);

async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(" | ")}`)).toEqual([]);
}

test('màn đăng nhập: cỡ nút, ô nhập 44px, axe', async ({ page }) => {
  await page.goto(STUDENT);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), b.what).toBe(true);
  await axe(page);
});

test('card làm bài, nhắc Submit 2,6 giây, First try, Try again, card kết thúc: mép 26px, cỡ nút, card không đổi chiều cao, axe', async ({ page }) => {
  await login(page, E2E.student.username, E2E.student.password);
  const d = CHOOSE.find((x) => x.code === '60113');
  if (!d) throw new Error('thiếu 60113');
  await send(page, d.code);
  const task = lastTask(page);
  const work = task.getByTestId('work-card');
  await expect(work).toBeVisible();
  expect(Math.abs((await gapToComposer(page, page.locator('.chat__inner > *').last())) - 26)).toBeLessThanOrEqual(1);
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), b.what).toBe(true);
  await axe(page);

  // Nhắc "chưa điền đủ" hiện trên nút Submit khoảng 2,6 giây; card không đổi chiều cao.
  const h0 = (await work.boundingBox())?.height;
  const submit = work.locator('.g-submit');
  await submit.click();
  const t0 = Date.now();
  await expect(submit).toHaveText(/Answer all 6 items first/);
  expect((await work.boundingBox())?.height).toBe(h0);
  await expect(submit).toHaveText('Submit', { timeout: 5000 });
  const shown = Date.now() - t0;
  expect(shown).toBeGreaterThan(2200);
  expect(shown).toBeLessThan(3400);

  const { answers } = firstAnswers(d);
  for (const [i, a] of answers.entries()) await pick(work, d, i, a);
  await submit.click();
  const tryAgain = task.getByTestId('try-again-card');
  await expect(tryAgain).toBeVisible();
  expect(Math.abs((await gapToComposer(page, tryAgain)) - 26)).toBeLessThanOrEqual(1);
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), b.what).toBe(true);

  // Dòng trạng thái "Not yet." không làm card đổi chiều cao (gợi ý cùng độ dài thì chiều cao giữ nguyên).
  const status0 = await tryAgain.locator('.g-status').boundingBox();
  const keys = (d.body.items ?? []).map((x) => x.key);
  const aside = (await tryAgain.locator('.g-card__aside').textContent()) ?? '';
  const item = Number(/Item (\d+)/.exec(aside)?.[1]) - 1;
  const wrong = (d.body.labels ?? []).find((l) => l !== keys[item] && l !== answers[item]) as string;
  await tryAgain.getByRole('button', { name: `${item + 1} ${wrong}`, exact: true }).click();
  await expect(tryAgain.getByText('Not yet.')).toBeVisible();
  expect((await tryAgain.locator('.g-status').boundingBox())?.height).toBe(status0?.height);
  await axe(page);

  for (let guard = 0; guard < 6; guard++) {
    if (await task.getByTestId('finish-card').isVisible()) break;
    const a = (await tryAgain.locator('.g-card__aside').textContent()) ?? '';
    const n = Number(/Item (\d+)/.exec(a)?.[1]) - 1;
    await tryAgain.getByRole('button', { name: `${n + 1} ${keys[n]}`, exact: true }).click();
    await expect(task.getByTestId('finish-card').or(tryAgain.getByText('✓ Correct'))).toBeVisible();
    await expect(tryAgain.getByText('✓ Correct')).toBeHidden();
  }
  await expect(task.getByTestId('finish-card')).toBeVisible();
  await expect(page.getByText('Ready for the next one?')).toBeVisible();
  expect(Math.abs((await gapToComposer(page, page.locator('.chat__inner > *').last())) - 26)).toBeLessThanOrEqual(1);
  await task.getByRole('button', { name: 'See details' }).click();
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), b.what).toBe(true);
  await axe(page);
  expect(await page.getByText(/show answer/i).count()).toBe(0);
});

test('bài nghe tổng: bảng đáp án chỉ hiện sau lượt nghe 1; keypad: cỡ nút và axe', async ({ page }) => {
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, '60123');
  const task = lastTask(page);
  await expect(task.getByTestId('listen-card')).toBeVisible();
  await expect(task.getByTestId('work-card')).toHaveCount(0);
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), b.what).toBe(true);
  await listenThrough(task);
  await expect(task.getByRole('slider')).toBeVisible();
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), b.what).toBe(true);
  await axe(page);
  await page.getByRole('button', { name: 'Enter code' }).first().click();
  await expect(page.locator('.g-keypad')).toBeVisible();
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), b.what).toBe(true);
  await axe(page);
});
