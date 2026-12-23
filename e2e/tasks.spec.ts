// Soạn bài (Kế hoạch v2 12.4, phần 4C): Admin tạo bài mới ở Khối 9 Unit 98, chạy thử, xuất bản, học sinh làm; sửa nháp không
// đổi bản đang chạy; tải audio; mở đủ 14 dạng. Chạy sau console.spec vì làm Kho Task có thêm bài.
import { expect, test, type Page } from '@playwright/test';
import { FORM_DEFS } from '@gsec/content';
import { loadContent } from '../tools/lib/content';
import { wavOf } from '../apps/api/test/helpers/wav';
import { E2E } from './accounts';
import { CONSOLE, STUDENT, answer, axe, lastTask, login, send } from './helpers';

async function openLibrary(page: Page) {
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await page.getByRole('button', { name: 'Kho Task' }).click();
  await expect(page.getByRole('heading', { name: /^Kho Task/ })).toBeVisible();
}
/** Ô của biểu mẫu soạn; panel xem trước có thể có chữ giống. */
const form = (page: Page) => page.locator('.editor__form');
const chip = async (page: Page, label: string, values: string[]) => {
  for (const v of values) {
    await form(page).getByLabel(`Thêm vào ${label}`).first().fill(v);
    await page.keyboard.press('Enter');
  }
};
/** Nút của trình soạn chỉ có hai bậc 36 và 28; panel xem trước dùng cỡ điện thoại nên không tính. */
const heights = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.g-btn')].filter((b) => !b.closest('.preview__phone') && b.getBoundingClientRect().height > 0).map((b) => Math.round(b.getBoundingClientRect().height)),
  );

test('tạo bài mới, chạy thử, xuất bản, học sinh làm; sửa nháp không đổi bản đang chạy; audio thật', async ({ page, browser }) => {
  test.slow();
  await openLibrary(page);
  await page.getByRole('button', { name: '+ Task' }).click();
  await page.getByRole('combobox', { name: 'Khối' }).selectOption('9');
  await page.getByLabel('Unit', { exact: true }).fill('98');
  await expect(page.getByText(/Task ID: 99811/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu và xuất bản' })).toBeDisabled();

  await form(page).getByLabel('Tên bài').fill('E2E new task');
  await form(page).getByLabel('Lời dẫn · tiêu đề').fill('Task 1 · Choose');
  await form(page).getByLabel('Lời dẫn · nội dung').fill('Choose the best answer.');
  await form(page).getByLabel('Lời dẫn tiếng Việt').fill('Chọn đáp án đúng.');
  await form(page).getByRole('combobox', { name: /^Đáp án/ }).selectOption('b');
  await form(page).getByLabel('Câu đầy đủ').fill('The answer is b.');
  for (const [i, h] of ['Read again.', 'Look at the verb.', 'Đọc lại động từ.'].entries()) await form(page).getByLabel(/^Bậc/).nth(i).fill(h);
  await expect(page.getByText('Đủ điều kiện xuất bản.')).toBeVisible();

  // Chạy thử trong panel: sai một lần, sửa đúng, tới card kết thúc.
  const phone = page.locator('.preview__phone');
  await expect(phone.getByText('Choose the best answer.')).toBeVisible();
  await phone.getByRole('button', { name: '1 a', exact: true }).click();
  await phone.getByRole('button', { name: 'Submit' }).click();
  await expect(phone.getByTestId('try-again-card')).toContainText('Read again.');
  await phone.getByTestId('try-again-card').getByRole('button', { name: '1 b', exact: true }).click();
  await expect(phone.getByTestId('finish-card')).toBeVisible();
  expect((await heights(page)).every((h) => h === 36 || h === 28)).toBe(true);
  await axe(page);

  await page.getByRole('button', { name: 'Lưu và xuất bản' }).click();
  await expect(page.getByText('Đã tạo và xuất bản 99811.')).toBeVisible();

  const hs = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
  await login(hs, E2E.student.username, E2E.student.password, `${STUDENT}/?audio=fast`);
  await send(hs, '99811');
  const work = lastTask(hs).getByTestId('work-card');
  await work.getByRole('button', { name: '1 b', exact: true }).click();
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(lastTask(hs).getByTestId('finish-card')).toBeVisible();

  // Nháp: đổi tên và thêm audio, học sinh vẫn thấy bản cũ cho tới khi xuất bản.
  await form(page).getByLabel('Tên bài').fill('E2E renamed');
  await form(page).getByRole('combobox', { name: /^Nguồn audio/ }).selectOption('file');
  await form(page).getByLabel(/^Tệp MP3/).setInputFiles({ name: 'listen.wav', mimeType: 'audio/wav', buffer: Buffer.from(wavOf(2000)) });
  await expect(form(page).getByLabel('Nghe tệp audio của bài')).toBeVisible();
  await form(page).getByLabel('Kết thúc (giây)').fill('2');
  await form(page).getByLabel('Chữ của đoạn 1').fill('The answer is b.');
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByText(/Đã lưu nháp/)).toBeVisible();
  const seen = async () => (await (await hs.request.get(`${STUDENT}/api/tasks/99811`)).json()) as { task: { title: string; body: { audio?: { file?: string } } } };
  expect((await seen()).task).toMatchObject({ title: 'E2E new task' });
  await page.getByRole('button', { name: 'Xuất bản', exact: true }).click();
  await expect(page.getByText(/^Đã xuất bản/)).toBeVisible();
  expect((await seen()).task).toMatchObject({ title: 'E2E renamed', body: { audio: { file: expect.stringMatching(/\.wav$/) } } });

  // Học sinh nghe tệp thật: không còn dòng báo giả lập, nghe hết mới hiện bảng đáp án.
  await send(hs, '99811');
  const listen = lastTask(hs).getByTestId('listen-card');
  await expect(listen).toBeVisible();
  await expect(listen).not.toContainText('simulated');
  await listen.getByRole('button', { name: 'Play' }).click();
  await expect(lastTask(hs).getByTestId('work-card')).toBeVisible({ timeout: 15_000 });
  await hs.context().close();

  // Đã có lượt làm: không xóa được, ẩn thì được.
  await page.getByText('Quản lý bài: đổi Task ID, ẩn, xóa').click();
  await page.getByRole('button', { name: 'Xóa hẳn' }).click();
  await answer(page, 'Xóa hẳn', '99811');
  await expect(page.getByText(/chỉ ẩn được/)).toBeVisible();
  await page.getByRole('button', { name: 'Ẩn bài' }).click();
  await answer(page, 'Ẩn bài');
  await expect(page.getByText('Đã ẩn bài.')).toBeVisible();
});

test('mở đủ 14 dạng: bài thật hiện xem trước, chưa sửa thì chưa có gì để lưu; axe', async ({ page }) => {
  test.slow();
  const docs = loadContent().map((f) => f.data as { code: string; form: string });
  await openLibrary(page);
  for (const def of FORM_DEFS) {
    const code = docs.find((d) => d.form === def.id)?.code as string;
    await page.getByRole('button', { name: `Soạn ${code}` }).click();
    await expect(page.getByRole('heading', { name: `Nội dung · ${def.name}` })).toBeVisible();
    await expect(page.locator(`.preview__phone [data-form="${def.id}"], .preview__phone [data-testid="work-card"]`).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lưu nháp' })).toBeDisabled();
    await axe(page);
    await page.getByRole('button', { name: '← Kho Task' }).click();
  }
});

test('60165: ba lời sửa AI nháp duyệt được trên giao diện; thử câu', async ({ page }) => {
  await openLibrary(page);
  await page.getByRole('button', { name: 'Soạn 60165' }).click();
  await page.getByLabel('Câu của học sinh').fill("It's in Da Nang. My school has a library.");
  await expect(page.getByText(/khớp "school" · khớp/)).toBeVisible();
  await page.getByRole('button', { name: 'Duyệt tất cả (3)' }).click();
  await expect(page.getByRole('button', { name: 'Duyệt tất cả (0)' })).toBeDisabled();
  await chip(page, 'Nhóm 1 (có một cụm là đạt)', ['classroom']);
  await page.getByRole('button', { name: 'Lưu nháp' }).click();
  await expect(page.getByText(/bản nháp v2 chưa xuất bản/)).toBeVisible();
});
