// Sáu việc thường ngày của Admin làm hoàn toàn bằng bàn phím (Kế hoạch v2 12.7, D4.2): Tab tới được mọi nút cần dùng,
// tiêu điểm luôn nhìn thấy, không bị thanh dính che, làm xong không rơi về đầu trang; hộp và menu đạt axe.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { E2E } from './accounts';
import { CONSOLE, axe, login, send, STUDENT } from './helpers';

/** Bấm Tab tới khi `target` có tiêu điểm; chỗ đang đứng phải nhìn thấy được. */
async function tabTo(page: Page, target: Locator, max = 160) {
  await expect(target).toBeVisible();
  for (let i = 0; i < max; i += 1) {
    if (await target.evaluate((el) => el === document.activeElement)) {
      const state = await target.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return { seen: top !== null && (el.contains(top) || top.contains(el)), ring: getComputedStyle(el).outlineStyle !== 'none' };
      });
      expect(state, `tiêu điểm phải nhìn thấy được: ${String(target)}`).toEqual({ seen: true, ring: true });
      return i;
    }
    await page.keyboard.press('Tab');
  }
  throw new Error(`Tab ${max} lần không tới được ${String(target)}`);
}
async function press(page: Page, target: Locator) {
  await tabTo(page, target);
  await page.keyboard.press('Enter');
}
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
const kept = (page: Page) => expect.poll(() => page.evaluate(() => document.activeElement?.tagName), { message: 'tiêu điểm rơi về đầu trang' }).not.toBe('BODY');

test.beforeEach(async ({ page }) => {
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await expect(page.getByRole('heading', { name: /^Tài khoản \(/ })).toBeVisible();
});

test('bàn phím: tạo học sinh, chép mật khẩu tạm; đặt lại mật khẩu', async ({ page }) => {
  await press(page, button(page, '+ Tài khoản'));
  await expect(page.getByRole('textbox', { name: 'Tên đăng nhập' })).toBeFocused();
  await page.keyboard.type('e2e-ban-phim');
  await tabTo(page, page.getByLabel('Họ tên học sinh'));
  await page.keyboard.type('Em Bàn Phím');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Đã tạo "e2e-ban-phim"' })).toBeVisible();
  await press(page, button(page, 'Đã chép, đóng'));
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await kept(page);

  await press(page, button(page, 'Thao tác khác với e2e-ban-phim'));
  await expect(page.getByRole('menuitem', { name: 'Đặt lại mật khẩu' })).toBeFocused();
  await axe(page);
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Khóa' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Thao tác khác với e2e-ban-phim')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await axe(page);
  await press(page, page.getByRole('dialog').getByRole('button', { name: 'Đặt lại mật khẩu' }));
  await press(page, button(page, 'Đã chép, đóng'));
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await kept(page);
});

test('bàn phím: tìm, sửa, lưu, xuất bản một bài; gỡ rồi xuất bản lại', async ({ page }) => {
  await press(page, button(page, 'Kho Task'));
  await tabTo(page, page.getByLabel('Tìm mã hoặc tên'));
  await page.keyboard.type('60122');
  await press(page, button(page, 'Soạn 60122'));
  const title = page.locator('.editor__form').getByLabel('Tên bài');
  await expect(title).toBeVisible();
  await kept(page);
  await press(page, button(page, 'Nội dung'));
  await page.keyboard.press('Shift+Tab');
  await tabTo(page, title);
  const old = await title.inputValue();
  await page.keyboard.press('End');
  await page.keyboard.type(' (thử)');
  await page.keyboard.press('Control+s');
  await expect(page.getByText(/^Đã lưu nháp/)).toBeVisible();
  await expect(title).toBeFocused();
  await press(page, button(page, 'Xuất bản'));
  await expect(page.getByText(/^Đã xuất bản/)).toBeVisible();
  await kept(page);
  await tabTo(page, title);
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type(old);
  await press(page, button(page, 'Xuất bản'));
  await expect(page.getByText(/· chưa có thay đổi/)).toBeVisible();

  await press(page, button(page, '← Kho Task'));
  for (const [item, yes] of [['Gỡ xuất bản', true], ['Xuất bản', false]] as const) {
    await press(page, button(page, 'Thao tác khác với 60122'));
    await expect(page.getByRole('menuitem', { name: item, exact: true })).toBeFocused();
    await page.keyboard.press('Enter');
    if (yes) {
      // Tiêu điểm đầu ở nút an toàn.
      await expect(button(page, 'Giữ nguyên')).toBeFocused();
      await press(page, page.getByRole('dialog').getByRole('button', { name: 'Gỡ xuất bản' }));
    }
    await expect(page.getByText(`60122: đã ${item.toLowerCase()}.`)).toBeVisible();
    await kept(page);
  }
});

test('bàn phím: xử lý báo lỗi; sửa một câu Coach rồi trả về mặc định', async ({ page, browser }) => {
  const hs = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage();
  await login(hs, E2E.student.username, E2E.student.password, `${STUDENT}/?audio=fast`);
  await send(hs, '60121');
  await hs.getByRole('button', { name: /^Menu/ }).click();
  await hs.getByRole('button', { name: 'Báo lỗi' }).click();
  await hs.getByRole('dialog').getByRole('textbox').fill('Bàn phím: chữ mờ');
  await hs.getByRole('dialog').getByRole('button', { name: 'Gửi', exact: true }).click();
  await expect(hs.getByText(/Đã gửi, cảm ơn em/)).toBeVisible();
  await hs.context().close();

  await press(page, button(page, 'Giám sát'));
  const row = page.getByRole('row').filter({ hasText: 'Bàn phím: chữ mờ' });
  await press(page, row.getByRole('button', { name: 'Mở bài 60121' }));
  await expect(page.getByRole('heading', { name: /^60121 ·/ })).toBeVisible();
  await page.goBack();
  await press(page, row.getByRole('button', { name: /^Đánh dấu đã xử lý/ }));
  await expect(row).toHaveCount(0);
  await kept(page);

  await press(page, button(page, 'Cấu hình'));
  await press(page, button(page, 'Câu Coach chung'));
  await tabTo(page, page.getByLabel('Tìm câu'));
  await page.keyboard.type('Lời chào khi mở');
  const hello = page.getByLabel(/^Lời chào khi mở App/);
  await tabTo(page, hello);
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.type('Hello again, {name}!');
  // Cấu hình không có bản nháp, lưu là có hiệu lực ngay nên không có phím tắt.
  await press(page, button(page, 'Lưu câu Coach'));
  await expect(page.getByText(/^Đã lưu\. Học sinh/)).toBeVisible();
  await kept(page);
  await press(page, button(page, /^Về mặc định: Lời chào/));
  await kept(page);
  await press(page, button(page, 'Lưu câu Coach'));
  await expect(button(page, 'Lưu câu Coach')).toBeDisabled();
});
