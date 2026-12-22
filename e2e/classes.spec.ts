// Một lớp dùng thử (Kế hoạch v2 12.4.1): giáo viên tạo lớp, mời, học sinh chấp nhận và làm bài, giáo viên xem kết quả, xuất CSV.
import { readFile } from 'node:fs/promises';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { E2E } from './accounts';
import { ALLOWED, CHOOSE, CONSOLE, STUDENT, axe, buttonHeights, lastTask, login, pick, send } from './helpers';

const PHONE = { width: 375, height: 812 };

async function studentPage(browser: Browser) {
  const page = await (await browser.newContext({ viewport: PHONE })).newPage();
  await login(page, E2E.member.username, E2E.member.password, `${STUDENT}/?audio=fast`);
  return page;
}

const sheet = (page: Page) => page.getByRole('dialog', { name: 'Lớp học' });

async function openSheet(page: Page) {
  await page.getByRole('button', { name: /^Menu/ }).click();
  await page.getByRole('button', { name: /^Lớp học/ }).click();
  await expect(sheet(page)).toBeVisible();
}

/** Làm đúng hết 60113 rồi đợi card kết thúc. */
async function do60113(page: Page) {
  const d = CHOOSE.find((x) => x.code === '60113') as (typeof CHOOSE)[number];
  await send(page, d.code);
  const work = lastTask(page).getByTestId('work-card');
  for (const [i, it] of (d.body.items ?? []).entries()) await pick(work, d, i, it.key);
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(lastTask(page).getByTestId('finish-card')).toBeVisible();
}

test('một lớp: mã lớp, lời mời, làm bài, tiến độ, CSV, rời lớp', async ({ page, browser }) => {
  test.setTimeout(180_000);
  await login(page, E2E.teacher.username, E2E.teacher.password, CONSOLE);
  await expect(page.getByRole('heading', { name: 'Lớp của tôi' })).toBeVisible();
  await page.getByLabel('Tên lớp').fill('6A thử');
  await page.getByRole('button', { name: 'Tạo lớp' }).click();
  await page.getByRole('button', { name: 'Mở lớp 6A thử' }).click();
  const code = (await page.locator('.code').textContent()) as string;
  await axe(page);

  // Học sinh chưa ở lớp nào: Coach nhắc; vào bằng mã sau khi xem trước.
  const hs = await studentPage(browser);
  await expect(hs.getByText(/Got a class code/)).toBeVisible();
  await openSheet(hs);
  await sheet(hs).getByLabel('Mã lớp', { exact: true }).fill('AAAAAA');
  await sheet(hs).getByRole('button', { name: 'Tìm lớp' }).click();
  await expect(sheet(hs).getByText(/Không tìm thấy lớp/)).toBeVisible();
  await sheet(hs).getByLabel('Mã lớp', { exact: true }).fill(code.toLowerCase());
  await sheet(hs).getByRole('button', { name: 'Tìm lớp' }).click();
  await expect(sheet(hs).getByText(`Khối 6 · Giáo viên ${E2E.teacher.fullName} · 0 học sinh`)).toBeVisible();
  for (const b of await buttonHeights(hs)) expect(ALLOWED, b.what).toContain(b.h);
  await axe(hs);
  await sheet(hs).getByRole('button', { name: 'Chấp nhận vào lớp' }).click();
  await expect(sheet(hs).getByText('Em đã vào lớp 6A thử.')).toBeVisible();
  await sheet(hs).getByRole('button', { name: 'Về Coach' }).click();
  await do60113(hs);

  // Giáo viên thấy kết quả và mở được bài.
  await page.getByRole('button', { name: 'Tiến độ' }).click();
  const table = page.getByRole('region', { name: 'Bảng tiến độ' });
  await expect(table.getByText(/đúng ngay/)).toHaveCount(1);
  await axe(page);
  const file = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Xuất CSV' }).click();
  const csv = await readFile(await (await file).path(), 'utf8');
  expect(csv).toContain(E2E.member.fullName);
  await table.getByRole('button', { name: E2E.member.fullName }).click();
  await page.getByRole('button', { name: 'Xem bài 60113' }).click();
  await expect(page.getByText('Đạt lần 1').first()).toBeVisible();
  await axe(page);

  // Rời lớp: giáo viên mất quyền xem; mời lại thì học sinh thấy lời mời ở lần mở App sau.
  await openSheet(hs);
  await sheet(hs).getByRole('button', { name: 'Rời lớp' }).click();
  await sheet(hs).getByRole('button', { name: 'Rời lớp' }).click();
  await expect(sheet(hs).getByText('Em đã rời lớp 6A thử.')).toBeVisible();
  await page.getByRole('button', { name: '← Về lớp' }).click();
  await expect(page.getByText('Lớp chưa có học sinh.')).toBeVisible();
  await page.getByRole('button', { name: 'Học sinh', exact: true }).click();
  await page.getByLabel('Mời theo tên đăng nhập').fill(E2E.member.username);
  await page.getByRole('button', { name: 'Gửi lời mời' }).click();
  await expect(page.getByText('Lời mời đang chờ (1)')).toBeVisible();
  await hs.reload();
  await hs.getByRole('button', { name: 'Xem lời mời' }).click();
  await sheet(hs).getByRole('button', { name: 'Chấp nhận' }).click();
  await expect(sheet(hs).getByText('Em đã vào lớp 6A thử.')).toBeVisible();
  await hs.context().close();
});

test('giáo viên khác không thấy và không gọi được lớp của người khác', async ({ page, browser }) => {
  await login(page, E2E.teacher.username, E2E.teacher.password, CONSOLE);
  await page.getByLabel('Tên lớp').fill('6B riêng');
  await page.getByRole('button', { name: 'Tạo lớp' }).click();
  await expect(page.getByRole('button', { name: 'Mở lớp 6B riêng' })).toBeVisible();
  const list = (await (await page.request.get(`${CONSOLE}/api/classes`)).json()) as { classes: { id: string }[] };
  const other = await (await browser.newContext()).newPage();
  await login(other, E2E.otherTeacher.username, E2E.otherTeacher.password, CONSOLE);
  await expect(other.getByText('Chưa có lớp nào.')).toBeVisible();
  for (const k of list.classes) {
    for (const p of ['', '/progress', '/mistakes']) expect((await other.request.get(`${CONSOLE}/api/classes/${k.id}${p}`)).status()).toBe(404);
  }
  await other.context().close();
});
