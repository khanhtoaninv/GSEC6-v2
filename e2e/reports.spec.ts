// Báo cáo, xong Lesson, nghe ghi âm (Kế hoạch v2 12.4, phần 4B): học sinh xong mã cuối của Lesson 1, xem 60110, nói một câu;
// giáo viên của lớp nghe lại đúng câu đó và mở báo cáo. Micro giả của Chrome.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { loadContent } from '../tools/lib/content';
import { E2E } from './accounts';
import { ALLOWED, CHOOSE, CONSOLE, STUDENT, axe, buttonHeights, lastTask, login, pick, send } from './helpers';

async function studentPage(browser: Browser) {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 }, permissions: ['microphone'] })).newPage();
  await login(page, E2E.reporter.username, E2E.reporter.password, `${STUDENT}/?audio=fast`);
  return page;
}

async function joinClass(gv: Page, hs: Page, name: string) {
  await gv.getByLabel('Tên lớp').fill(name);
  await gv.getByRole('button', { name: 'Tạo lớp' }).click();
  await gv.getByRole('button', { name: `Mở lớp ${name}` }).click();
  const code = (await gv.locator('.code').textContent()) as string;
  await hs.getByRole('button', { name: /^Menu/ }).click();
  await hs.getByRole('button', { name: /^Lớp học/ }).click();
  const sheet = hs.getByRole('dialog', { name: 'Lớp học' });
  await sheet.getByLabel('Mã lớp', { exact: true }).fill(code);
  await sheet.getByRole('button', { name: 'Tìm lớp' }).click();
  await sheet.getByRole('button', { name: 'Chấp nhận vào lớp' }).click();
  await sheet.getByRole('button', { name: 'Về Coach' }).click();
}

/** 60133: câu đầu nói bằng micro, các câu sau gõ. */
async function speakFirst(page: Page) {
  const doc = loadContent().find((f) => (f.data as { code: string }).code === '60133')?.data as unknown as { body: { items: { accept: string[] }[] } };
  await send(page, '60133');
  const card = lastTask(page).getByTestId('unit-card');
  await card.getByRole('button', { name: 'Record' }).click();
  await expect(card.getByText('1 sec · tap to stop')).toBeVisible();
  await card.getByRole('button', { name: 'Stop' }).click();
  await card.getByRole('textbox', { name: 'You said' }).fill(doc.body.items[0]?.accept[0] as string);
  await card.getByRole('button', { name: "That's right" }).click();
  await expect(card.locator('.g-card__title')).toHaveText('Sentence 2');
  await card.getByRole('button', { name: 'Type' }).click();
  for (const [i, it] of doc.body.items.entries()) {
    if (i === 0) continue;
    await expect(card.locator('.g-card__title')).toHaveText(`Sentence ${i + 1}`);
    await card.locator('.t-entry input').fill(it.accept[0] as string);
    await card.locator('.t-entry input').press('Enter');
  }
  await expect(lastTask(page).getByTestId('finish-card')).toBeVisible();
}

test('xong Lesson: lời mừng, báo cáo của học sinh; giáo viên nghe ghi âm và xem báo cáo', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const hs = await studentPage(browser);
  const d = CHOOSE.find((x) => x.code === '60113') as (typeof CHOOSE)[number];
  await send(hs, d.code);
  const work = lastTask(hs).getByTestId('work-card');
  for (const [i, it] of (d.body.items ?? []).entries()) await pick(work, d, i, it.key);
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(hs.getByText('Lesson 1 complete! Well done.')).toBeVisible();
  await axe(hs);
  await hs.getByRole('button', { name: 'See report 60110' }).click();
  const card = hs.getByTestId('report-card');
  await expect(card.getByText('6 of 6 tasks done')).toBeVisible();
  // Thường là 3. Thành 4 khi e2e chạy vắt qua 0 giờ Việt Nam: dữ liệu gieo hôm trước, bài 60113 làm hôm sau.
  await expect(card.getByText(/^Days in a row: [34]$/)).toBeVisible();
  await card.getByRole('button', { name: 'See results' }).click();
  await expect(card.getByText('Kept, with a note')).toBeVisible();
  // Báo cáo của học sinh không có điểm cho bài mở (B7) và không so sánh với bạn.
  await expect(card.getByText(/\/100/)).toHaveCount(0);
  for (const b of await buttonHeights(hs)) expect(ALLOWED, b.what).toContain(b.h);
  await axe(hs);

  await login(page, E2E.teacher.username, E2E.teacher.password, CONSOLE);
  await joinClass(page, hs, '6A báo cáo');
  await speakFirst(hs);

  await page.getByRole('button', { name: 'Tiến độ' }).click();
  await page.getByRole('region', { name: 'Bảng tiến độ' }).getByRole('button', { name: E2E.reporter.fullName }).click();
  await page.getByRole('button', { name: 'Xem bài 60133' }).click();
  await expect(page.getByRole('button', { name: /^Nghe câu/ })).toHaveCount(1);
  const heard = page.waitForResponse((r) => r.url().includes('/recordings/1'));
  await page.getByRole('button', { name: 'Nghe câu 1' }).click();
  expect((await heard).headers()['content-type']).toBe('audio/wav');
  await expect.poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => a.duration)).toBeGreaterThan(0.5);
  await axe(page);

  await page.getByRole('button', { name: 'Báo cáo' }).click();
  await expect(page.getByText('7/47 mã bắt buộc')).toBeVisible();
  await page.getByLabel('Báo cáo').selectOption('1');
  await expect(page.getByText('6/6 mã bắt buộc · đã hoàn thành')).toBeVisible();
  await axe(page);
  await hs.context().close();
});
