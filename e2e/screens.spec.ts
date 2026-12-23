// Ảnh chụp khổ 375×812 để chủ dự án duyệt (Kế hoạch v2 12.1 Q6, 12.2 bước 2.11, 12.3 bước 3.14, 12.4 bước 4.5, phần 4B). Chỉ chạy khi E2E_SCREENS=1:
//   $env:E2E_SCREENS=1; pnpm e2e screens.spec.ts --project=mobile -g "GĐ4A"
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { ROOT, loadContent } from '../tools/lib/content';
import { E2E } from './accounts';
import { CHOOSE, CONSOLE, STUDENT, answer, firstAnswers, lastTask, login, pick, repair, send } from './helpers';

test.skip(!process.env.E2E_SCREENS, 'Chỉ chụp khi E2E_SCREENS=1');

/** Hàm chụp vào `docs/Ảnh GĐn/`. */
function album(name: string) {
  const out = join(ROOT, 'Tài liệu', 'docs', name);
  mkdirSync(out, { recursive: true });
  return (page: Page, file: string) => page.screenshot({ path: join(out, `${file}.png`), animations: 'disabled' });
}

test('chụp các màn GĐ1', async ({ page }) => {
  const shot = album('Ảnh GĐ1');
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

interface Gd2Doc {
  code: string;
  body: { groups: { key: string[] }[]; items: { key?: string; accept: string[] }[] };
}
const body = (code: string) => (loadContent().find((f) => (f.data as unknown as Gd2Doc).code === code)?.data as unknown as Gd2Doc).body;

/** Mở một mã; đang làm dở mã khác thì Switch. */
async function open(page: Page, code: string): Promise<Locator> {
  const busy = (await page.locator('.chat__task').count()) > 0 && !(await lastTask(page).getByTestId('finish-card').isVisible());
  await send(page, code);
  if (busy) await page.getByRole('button', { name: 'Switch' }).last().click();
  await expect(lastTask(page).getByTestId(/^(work|unit)-card$/)).toBeVisible();
  return lastTask(page);
}

test('chụp các màn GĐ2', async ({ page }) => {
  const shot = album('Ảnh GĐ2');
  await login(page, E2E.student.username, E2E.student.password);

  // Sắp xếp theo nhãn: hai dãy, sai một chỗ ở dãy A.
  const task = await open(page, '60144');
  await shot(page, '01-sap-xep-lam-bai');
  const [a, b] = body('60144').groups.map((g) => [...g.key]) as [string[], string[]];
  const right = [...a];
  a.splice(0, 3, right[1] as string, right[2] as string, right[0] as string);
  for (const [g, row] of [a, b].entries()) for (const l of row) await task.locator('.t-seq').nth(g).locator('.g-option').getByText(l, { exact: true }).click();
  await task.getByRole('button', { name: 'Submit' }).click();
  const fix = task.getByTestId('try-again-card');
  await expect(fix).toBeVisible();
  await shot(page, '02-sap-xep-try-again');
  for (const k of [0, 1, 2]) {
    await expect(fix.locator('.g-card__aside')).toContainText(`Place ${k + 1}`);
    await fix.locator('.g-option').getByText(right[k] as string, { exact: true }).click();
  }
  const finish = () => lastTask(page).getByTestId('finish-card');
  await finish().getByRole('button', { name: 'See details' }).click();
  await finish().scrollIntoViewIfNeeded();
  await shot(page, '03-sap-xep-ket-thuc');

  // Điền chỗ trống.
  await open(page, '60131');
  await shot(page, '04-dien-cho-trong');

  // Từng đơn vị bằng Speak giả lập rồi Type.
  const items = body('60163').items.map((i) => i.key ?? (i.accept[0] as string));
  const card = (await open(page, '60163')).getByTestId('unit-card');
  await shot(page, '05-tung-cau-speak');
  await card.getByRole('button', { name: 'Record' }).click();
  await expect(card.getByText('1 sec · tap to stop')).toBeVisible();
  await shot(page, '06-dang-ghi-am');
  await card.getByRole('button', { name: 'Stop' }).click();
  await card.getByRole('textbox', { name: 'You said' }).fill(items[0] as string);
  await shot(page, '07-you-said');
  await card.getByRole('button', { name: "That's right" }).click();
  await expect(card.locator('.g-card__title')).toHaveText('Sentence 2');
  await card.getByRole('button', { name: 'Type' }).click();
  const field = card.locator('.t-entry input');
  await field.fill('We not have classes on Sunday.');
  await field.press('Enter');
  await expect(card.locator('.g-hint__count')).toHaveText('1/3');
  await shot(page, '08-sua-trong-card');
  await card.locator('.g-strip .g-cell').first().click();
  await shot(page, '09-xem-lai');
  await card.locator('.g-strip .g-cell').nth(1).click();
  for (const [i, s] of items.entries()) {
    if (i === 0) continue;
    await expect(card.locator('.g-card__title')).toHaveText(`Sentence ${i + 1}`);
    await field.fill(s);
    await field.press('Enter');
  }
  await expect(finish()).toBeVisible();
  await expect(page.getByText('Ready for the next one?')).toHaveCount(2);
  await shot(page, '10-sau-cau-cuoi');
  await finish().getByRole('button', { name: 'See details' }).click();
  await finish().scrollIntoViewIfNeeded();
  await shot(page, '11-tung-cau-ket-thuc');
});

/** Gõ câu trả lời vào card đang làm rồi gửi. */
async function typeAnswer(card: Locator, text: string) {
  await card.locator('.t-entry').getByRole('textbox').fill(text);
  await card.getByRole('button', { name: 'Submit' }).click();
}

// Ảnh 01–11 (micro, Nói theo mẫu, Hỏi–đáp) đã chụp ở bước 3.4–3.8; đây là 12 mã bài mở của bước 3.9–3.11.
test('chụp các màn GĐ3', async ({ page }) => {
  test.slow();
  const shot = album('Ảnh GĐ3');
  const finish = () => lastTask(page).getByTestId('finish-card');
  await login(page, E2E.student.username, E2E.student.password);

  // Viết theo khung: góp ý, giữ câu, card kết thúc.
  const write = (await open(page, '60115')).getByTestId('unit-card');
  await write.getByRole('button', { name: 'Type' }).click();
  await shot(page, '12-viet-theo-khung');
  await typeAnswer(write, 'Big school');
  await expect(write.getByText('One thing to check.')).toBeVisible();
  await shot(page, '13-gop-y-va-giu-cau');
  const lines = ['My school is big.', 'In my school bag, I have a pen.', 'I also have a ruler.', 'I feel happy at school.'];
  for (const [i, text] of lines.entries()) {
    await expect(write.locator('.g-card__title')).toHaveText(`Sentence ${i + 1}`);
    await typeAnswer(write, text);
  }
  await finish().getByRole('button', { name: 'See details' }).click();
  await finish().scrollIntoViewIfNeeded();
  await shot(page, '14-viet-ket-thuc');

  // Study with AI với bài vừa lưu: card nguồn, câu hỏi.
  await send(page, '60116');
  await expect(lastTask(page).getByTestId('source-card')).toContainText('Saved by you');
  await shot(page, '15-the-nguon-da-luu');
  await lastTask(page).getByRole('button', { name: /Start speaking/ }).click();
  await expect(lastTask(page).getByTestId('unit-card')).toBeVisible();
  await shot(page, '16-study-with-ai');

  // Đoạn văn: dải tiêu chí.
  const para = (await open(page, '60165')).getByTestId('unit-card');
  await para.getByRole('button', { name: 'Type' }).click();
  await typeAnswer(para, 'I like my school.');
  await expect(para.locator('.g-criteria .g-cell--fixed')).toHaveCount(2);
  await shot(page, '17-doan-van-tieu-chi');

  // Biểu mẫu: sai một dòng rồi sửa.
  const form = await open(page, '60154');
  const work = form.getByTestId('work-card');
  await work.getByRole('button', { name: 'Pine Hill School' }).click();
  for (const [i, text] of ['It has smart boards', 'I like English.', 'play basketball'].entries()) await work.getByRole('textbox').nth(i).fill(text);
  await shot(page, '18-bieu-mau');
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(form.getByTestId('try-again-card')).toBeVisible();
  await shot(page, '19-bieu-mau-sua-dong');
  await form.getByRole('button', { name: 'Keep it' }).click();
  await finish().getByRole('button', { name: 'See details' }).click();
  await finish().scrollIntoViewIfNeeded();
  await shot(page, '20-bieu-mau-ket-thuc');
  await open(page, '60175');
  await shot(page, '21-bieu-mau-7-dong');
});

test('chụp các màn GĐ4A', async ({ page, browser }) => {
  test.slow();
  const shot = album('Ảnh GĐ4');
  const gv = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await login(gv, E2E.teacher.username, E2E.teacher.password, CONSOLE);
  await gv.getByLabel('Tên lớp').fill('6A ảnh');
  await gv.getByRole('button', { name: 'Tạo lớp' }).click();
  await gv.getByRole('button', { name: 'Mở lớp 6A ảnh' }).click();
  await gv.getByLabel('Mời theo tên đăng nhập').fill(E2E.member.username);
  await gv.getByRole('button', { name: 'Gửi lời mời' }).click();
  await expect(gv.getByText('Lời mời đang chờ (1)')).toBeVisible();
  await shot(gv, '01-gv-mot-lop');

  await login(page, E2E.member.username, E2E.member.password);
  await expect(page.getByRole('button', { name: 'Xem lời mời' })).toBeVisible();
  await page.getByRole('button', { name: /^Menu/ }).click();
  await shot(page, '02-hs-loi-moi-va-menu');
  await page.getByRole('button', { name: /^Lớp học/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Lớp học' });
  await expect(sheet.getByRole('button', { name: 'Chấp nhận' })).toBeVisible();
  await shot(page, '03-hs-lop-hoc-loi-moi');
  await sheet.getByLabel('Mã lớp', { exact: true }).fill((await gv.locator('.code').textContent()) as string);
  await sheet.getByRole('button', { name: 'Tìm lớp' }).click();
  await expect(sheet.getByRole('button', { name: 'Chấp nhận vào lớp' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Không phải lớp của em' }).scrollIntoViewIfNeeded();
  await shot(page, '04-hs-xem-truoc-lop');
  await sheet.getByRole('button', { name: 'Chấp nhận vào lớp' }).click();
  await sheet.getByRole('button', { name: 'Rời lớp' }).click();
  await shot(page, '05-hs-hoi-roi-lop');
  await sheet.getByRole('button', { name: 'Ở lại' }).click();
  await sheet.getByRole('button', { name: 'Về Coach' }).click();

  const d = CHOOSE.find((x) => x.code === '60113') as (typeof CHOOSE)[number];
  const { answers, wrong } = firstAnswers(d);
  await send(page, d.code);
  const work = lastTask(page).getByTestId('work-card');
  for (const [i, a] of answers.entries()) await pick(work, d, i, a);
  await work.getByRole('button', { name: 'Submit' }).click();
  for (const i of wrong) {
    const card = lastTask(page).getByTestId('try-again-card');
    await expect(card.locator('.g-card__aside')).toContainText(`Item ${i + 1} `);
    await repair(card, d, i, d.body.items?.[i]?.key as string);
  }
  await expect(lastTask(page).getByTestId('finish-card')).toBeVisible();

  await gv.getByRole('button', { name: 'Tiến độ' }).click();
  await expect(gv.getByText(/đúng ngay/)).toBeVisible();
  await shot(gv, '06-gv-tien-do');
  await gv.getByRole('button', { name: 'Câu sai nhiều' }).click();
  await expect(gv.getByText(/1\/1 em/).first()).toBeVisible();
  await shot(gv, '07-gv-cau-sai-nhieu');
  await gv.getByRole('button', { name: 'Tiến độ' }).click();
  await gv.getByRole('button', { name: E2E.member.fullName }).click();
  await gv.getByRole('button', { name: 'Xem bài 60113' }).click();
  await expect(gv.getByText('Các lần trả lời')).toBeVisible();
  await shot(gv, '08-gv-chi-tiet-hoc-sinh');
  await gv.context().close();

  const ad = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await login(ad, E2E.admin.username, E2E.admin.password, CONSOLE);
  await ad.getByRole('button', { name: `Sửa hồ sơ ${E2E.member.username}`, exact: true }).click();
  await shot(ad, '09-admin-ho-so');
  await ad.context().close();
});

test('chụp các màn GĐ4B', async ({ page, browser }) => {
  test.slow();
  const shot = album('Ảnh GĐ4B');
  await login(page, E2E.reporter.username, E2E.reporter.password);
  const d = CHOOSE.find((x) => x.code === '60113') as (typeof CHOOSE)[number];
  await send(page, d.code);
  const work = lastTask(page).getByTestId('work-card');
  for (const [i, it] of (d.body.items ?? []).entries()) await pick(work, d, i, it.key);
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('Lesson 1 complete! Well done.')).toBeVisible();
  await shot(page, '01-hs-xong-lesson');
  await page.getByRole('button', { name: 'See report 60110' }).click();
  await expect(page.getByTestId('report-card')).toBeVisible();
  await shot(page, '02-hs-bao-cao-lesson');
  await page.getByRole('button', { name: 'See results' }).click();
  await page.getByTestId('report-card').getByText('60116').scrollIntoViewIfNeeded();
  await shot(page, '03-hs-ket-qua-tung-ma');
  await send(page, '60100');
  await expect(page.getByTestId('report-card')).toHaveCount(2);
  await shot(page, '04-hs-bao-cao-unit');

  const gv = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  await login(gv, E2E.teacher.username, E2E.teacher.password, CONSOLE);
  await gv.getByLabel('Tên lớp').fill('6B ảnh');
  await gv.getByRole('button', { name: 'Tạo lớp' }).click();
  await gv.getByRole('button', { name: 'Mở lớp 6B ảnh' }).click();
  await page.getByRole('button', { name: /^Menu/ }).click();
  await page.getByRole('button', { name: /^Lớp học/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Lớp học' });
  await sheet.getByLabel('Mã lớp', { exact: true }).fill((await gv.locator('.code').textContent()) as string);
  await sheet.getByRole('button', { name: 'Tìm lớp' }).click();
  await sheet.getByRole('button', { name: 'Chấp nhận vào lớp' }).click();
  await gv.getByRole('button', { name: 'Tiến độ' }).click();
  await gv.getByRole('button', { name: E2E.reporter.fullName }).click();
  await gv.getByRole('button', { name: 'Báo cáo' }).click();
  await expect(gv.getByText('6/47 mã bắt buộc')).toBeVisible();
  await shot(gv, '05-gv-bao-cao-unit');
  await gv.getByLabel('Báo cáo').selectOption('1');
  await expect(gv.getByText('6/6 mã bắt buộc · đã hoàn thành')).toBeVisible();
  await shot(gv, '06-gv-bao-cao-lesson');
  await gv.context().close();
});

test('chụp các màn GĐ4C', async ({ browser }) => {
  test.slow();
  const shot = album('Ảnh GĐ4C');
  const ad = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await login(ad, E2E.admin.username, E2E.admin.password, CONSOLE);
  await ad.getByRole('button', { name: 'Kho Task' }).click();
  await expect(ad.getByRole('heading', { name: /^Kho Task/ })).toBeVisible();
  await shot(ad, '01-kho-task');
  await ad.getByRole('button', { name: '+ Task' }).click();
  await expect(ad.locator('.preview__phone [data-testid="work-card"]')).toBeVisible();
  await shot(ad, '02-tao-task');
  await ad.getByRole('button', { name: '← Kho Task' }).click();
  // Ba dạng Chọn là mẫu của trình soạn, rồi mỗi nhóm dạng khác một màn.
  for (const [i, code] of ['60113', '60121', '60186', '60164', '60124', '60154', '60165'].entries()) {
    await ad.getByRole('button', { name: `Soạn ${code}` }).click();
    await expect(ad.locator('.preview__phone > *').nth(1)).toBeVisible();
    await ad.getByRole('heading', { name: /^Nội dung/ }).scrollIntoViewIfNeeded();
    await shot(ad, `${String(i + 3).padStart(2, '0')}-soan-${code}`);
    await ad.getByRole('button', { name: '← Kho Task' }).click();
  }
  await ad.getByRole('button', { name: 'Soạn 60116' }).click();
  await expect(ad.locator('.preview__phone > *').nth(1)).toBeVisible();
  await ad.getByText('Dữ liệu liên kết').scrollIntoViewIfNeeded();
  await shot(ad, '10-cap-lien-ket');
  await ad.context().close();
});

test('chụp các màn GĐ4D', async ({ page, browser }) => {
  test.slow();
  const shot = album('Ảnh GĐ4D');
  await login(page, E2E.student.username, E2E.student.password);
  await open(page, '60113');
  await page.getByRole('button', { name: /^Menu/ }).click();
  await shot(page, '01-hs-menu');
  await page.getByRole('button', { name: 'Báo lỗi' }).click();
  const sheet = page.getByRole('dialog', { name: 'Báo lỗi' });
  await sheet.getByRole('textbox').fill('Em chọn đúng rồi mà App vẫn báo sai ở câu 3.');
  await shot(page, '02-hs-bao-loi');
  await sheet.getByRole('button', { name: 'Gửi', exact: true }).click();
  await expect(sheet.getByText(/Đã gửi, cảm ơn em/)).toBeVisible();

  const ad = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await login(ad, E2E.admin.username, E2E.admin.password, CONSOLE);
  await ad.getByRole('button', { name: 'Task Form', exact: true }).click();
  await expect(ad.getByRole('button', { name: 'Sửa Nói theo mẫu' })).toBeVisible();
  await shot(ad, '03-task-form');
  await ad.getByRole('button', { name: 'Sửa Chọn · ma trận' }).click();
  await ad.getByRole('combobox', { name: 'Bài để xem trước' }).selectOption({ label: '60113 · School things' });
  await ad.getByText('Chung mọi dạng', { exact: true }).click();
  await ad.getByLabel(/^Nút gửi bài/).fill('Send my answers');
  await expect(ad.locator('.preview__phone').getByRole('button', { name: 'Send my answers' })).toBeVisible();
  await shot(ad, '04-task-form-chu');
  await ad.getByRole('button', { name: 'Tham số', exact: true }).click();
  await shot(ad, '05-task-form-tham-so');
  await ad.getByRole('button', { name: 'Nội dung phụ' }).click();
  await answer(ad, 'Bỏ thay đổi');
  await ad.getByText(/^60146 ·/).click();
  await shot(ad, '06-noi-dung-phu');
  await ad.getByRole('button', { name: 'Cấu hình' }).click();
  await expect(ad.getByText('Nguồn dịch vụ', { exact: true })).toBeVisible();
  await shot(ad, '07-cau-hinh-dich-vu');
  await ad.getByRole('button', { name: 'Câu Coach chung' }).click();
  await ad.getByText(/^Chào \(/).click();
  await shot(ad, '08-cau-hinh-cau-coach');
  await ad.getByRole('button', { name: 'Tin Zalo' }).click();
  await shot(ad, '09-cau-hinh-tin-zalo');
  await ad.getByRole('button', { name: 'Giám sát' }).click();
  await expect(ad.getByText(/App vẫn báo sai/)).toBeVisible();
  await shot(ad, '10-giam-sat-bao-loi');
  await ad.getByRole('button', { name: 'Nhật ký thao tác' }).click();
  await expect(ad.getByText('Đang tải…')).toHaveCount(0);
  await shot(ad, '11-giam-sat-nhat-ky');
  await ad.context().close();
});

test('chụp giao diện 0.5.7: 60111 trên điện thoại và khung trên máy tính', async ({ page }) => {
  const shot = album('Ảnh 0.5.7');
  const desktop = { width: 1440, height: 900 };
  const phone = { width: 375, height: 812 };
  await page.setViewportSize(desktop);
  await page.goto(STUDENT);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await shot(page, '01-pc-dang-nhap');
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, '60111');
  const switchTo = page.getByRole('button', { name: 'Switch' });
  if (await switchTo.isVisible().catch(() => false)) await switchTo.click();
  await expect(lastTask(page).getByTestId('listen-card')).toBeVisible();
  await lastTask(page).getByTestId('listen-card').getByRole('button', { name: 'Play' }).click();
  await expect(lastTask(page).getByTestId('work-card')).toBeVisible({ timeout: 20_000 });
  await shot(page, '02-pc-lam-bai');
  await page.setViewportSize(phone);
  await shot(page, '03-dien-thoai-lam-bai');
  const d = CHOOSE.find((x) => x.code === '60111');
  if (!d) throw new Error('thiếu 60111');
  const { answers } = firstAnswers(d);
  for (const [i, a] of answers.entries()) await pick(lastTask(page).getByTestId('work-card'), d, i, a);
  await lastTask(page).getByRole('button', { name: 'Submit' }).click();
  await expect(lastTask(page).getByTestId('try-again-card')).toBeVisible();
  await shot(page, '04-dien-thoai-try-again');
  await page.setViewportSize(desktop);
  await shot(page, '05-pc-try-again');
});
