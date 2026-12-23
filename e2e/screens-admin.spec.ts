// Ảnh chụp mọi trang Admin ở 1280×800 và 375×812 để chủ dự án duyệt (Kế hoạch v2 12.7), kèm phép đo:
// số dòng thấy được, tràn ngang, lỗi axe. Chỉ chạy khi E2E_SCREENS=1:
//   E2E_SCREENS=1 pnpm e2e screens-admin.spec.ts --project=mobile
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { ROOT } from '../tools/lib/content';
import { E2E } from './accounts';
import { CHOOSE, CONSOLE, answer, firstAnswers, lastTask, login, pick, repair, rowMenu, send } from './helpers';

test.skip(!process.env.E2E_SCREENS, 'Chỉ chụp khi E2E_SCREENS=1');

const OUT = join(ROOT, 'Tài liệu', 'docs', 'Ảnh 0.5.12');

async function shot(page: Page, file: string) {
  await expect(page.getByText('Đang tải…')).toHaveCount(0);
  await page.screenshot({ path: join(OUT, `${file}.png`), animations: 'disabled' });
  const m = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('tbody tr')].filter((r) => r.getBoundingClientRect().height > 0);
    return {
      rows: rows.length,
      seen: rows.filter((r) => r.getBoundingClientRect().bottom <= window.innerHeight).length,
      over: document.documentElement.scrollWidth - window.innerWidth,
      height: document.documentElement.scrollHeight,
      row: Math.round(rows.find((r) => r.querySelectorAll('td').length > 1)?.getBoundingClientRect().height ?? 0),
    };
  });
  const bad = (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
  process.stdout.write(`\nMEASURE ${file} rows=${m.rows} seen=${m.seen} rowH=${m.row} overflowX=${m.over} pageHeight=${m.height} axe=${bad.length ? bad.join(' ;; ') : 0}\n`);
}

const nav = (page: Page, name: string) => page.getByRole('navigation', { name: 'Công cụ' }).getByRole('button', { name, exact: true }).click();

async function narrowNav(page: Page, name: string) {
  await page.getByRole('button', { name: 'Mở menu công cụ' }).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
}

test('chụp các trang Admin', async ({ browser }) => {
  test.setTimeout(420_000);
  mkdirSync(OUT, { recursive: true });
  const fresh = async (width: number, height: number) => (await browser.newContext({ viewport: { width, height } })).newPage();

  // Dữ liệu: một lớp có một học sinh đã làm 60113 và một báo lỗi.
  const gv = await fresh(1280, 800);
  await login(gv, E2E.teacher.username, E2E.teacher.password, CONSOLE);
  await gv.getByLabel('Tên lớp').fill('6A ảnh');
  await gv.getByRole('button', { name: 'Tạo lớp' }).click();
  await gv.getByRole('button', { name: 'Mở lớp 6A ảnh' }).click();
  const code = (await gv.locator('.code').textContent()) as string;
  const st = await fresh(375, 812);
  await login(st, E2E.member.username, E2E.member.password);
  await st.getByRole('button', { name: /^Menu/ }).click();
  await st.getByRole('button', { name: /^Lớp học/ }).click();
  const sheet = st.getByRole('dialog', { name: 'Lớp học' });
  await sheet.getByLabel('Mã lớp', { exact: true }).fill(code);
  await sheet.getByRole('button', { name: 'Tìm lớp' }).click();
  await sheet.getByRole('button', { name: 'Chấp nhận vào lớp' }).click();
  await sheet.getByRole('button', { name: 'Về Coach' }).click();
  const d = CHOOSE.find((x) => x.code === '60113') as (typeof CHOOSE)[number];
  const { answers, wrong } = firstAnswers(d);
  await send(st, d.code);
  const work = lastTask(st).getByTestId('work-card');
  for (const [i, a] of answers.entries()) await pick(work, d, i, a);
  await work.getByRole('button', { name: 'Submit' }).click();
  for (const i of wrong) await repair(lastTask(st).getByTestId('try-again-card'), d, i, d.body.items?.[i]?.key as string);
  await expect(lastTask(st).getByTestId('finish-card')).toBeVisible();
  await st.getByRole('button', { name: /^Menu/ }).click();
  await st.getByRole('button', { name: 'Báo lỗi' }).click();
  const report = st.getByRole('dialog', { name: 'Báo lỗi' });
  await report.getByRole('textbox').fill('Em chọn đúng rồi mà App vẫn báo sai ở câu 3.');
  await report.getByRole('button', { name: 'Gửi', exact: true }).click();
  await st.context().close();
  await gv.context().close();

  const page = await fresh(1280, 800);
  await page.goto(CONSOLE);
  await expect(page.getByLabel('Tên đăng nhập')).toBeVisible();
  await shot(page, '01-dang-nhap');
  await login(page, E2E.admin.username, E2E.admin.password, CONSOLE);
  await expect(page.getByRole('heading', { name: /^Tài khoản \(/ })).toBeVisible();
  await shot(page, '02-tai-khoan');
  await page.getByRole('button', { name: `Thao tác khác với ${E2E.student.username}`, exact: true }).click();
  await shot(page, '03-tai-khoan-menu-dong');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: '+ Tài khoản' }).click();
  await shot(page, '04-tao-tai-khoan');
  await page.getByRole('textbox', { name: 'Tên đăng nhập' }).fill('e2e-anh');
  await page.getByLabel('Họ tên học sinh').fill('Học sinh Ảnh');
  await page.getByRole('button', { name: 'Tạo với mật khẩu tạm' }).click();
  await expect(page.getByRole('dialog', { name: 'Đã tạo "e2e-anh"' })).toBeVisible();
  await shot(page, '05-mat-khau-tam');
  await answer(page, 'Đã chép, đóng');
  await page.getByRole('button', { name: `Sửa hồ sơ ${E2E.member.username}`, exact: true }).click();
  await shot(page, '06-sua-ho-so');
  await page.keyboard.press('Escape');

  await nav(page, 'Lớp học');
  await expect(page.getByRole('heading', { name: 'Mọi lớp' })).toBeVisible();
  await shot(page, '07-lop-hoc');
  await page.getByRole('button', { name: 'Mở lớp 6A ảnh' }).click();
  await shot(page, '08-mot-lop');
  await page.getByRole('button', { name: 'Tiến độ' }).click();
  await shot(page, '09-tien-do');

  await nav(page, 'Kho Task');
  await expect(page.getByRole('heading', { name: /^Kho Task/ })).toBeVisible();
  await shot(page, '10-kho-task');
  // Mốc đo của D2.4: 1280×900.
  await page.setViewportSize({ width: 1280, height: 900 });
  await shot(page, '10b-kho-task-900');
  await page.setViewportSize({ width: 1280, height: 800 });
  for (const c of ['60111', '60112']) await page.getByLabel(`Chọn ${c}`).check();
  await shot(page, '11-kho-task-chon-nhieu');
  for (const c of ['60111', '60112']) await page.getByLabel(`Chọn ${c}`).uncheck();
  await rowMenu(page, '60113', 'Gỡ xuất bản');
  await shot(page, '12-hoi-truoc-khi-go');
  await answer(page, 'Gỡ xuất bản');
  await expect(page.getByText('60113: đã gỡ xuất bản.')).toBeVisible();
  await shot(page, '13-cau-bao-noi');
  await rowMenu(page, '60113', 'Xuất bản');
  await expect(page.getByText('60113: đã xuất bản.')).toBeVisible();
  await page.getByRole('button', { name: '+ Task' }).click();
  await expect(page.locator('.preview__phone [data-testid="work-card"]')).toBeVisible();
  await shot(page, '14-tao-task');
  await nav(page, 'Kho Task');
  await page.getByRole('button', { name: 'Soạn 60113' }).click();
  await expect(page.locator('.preview__phone > *').nth(1)).toBeVisible();
  await shot(page, '15-soan-60113');
  await page.getByRole('heading', { name: /^Nội dung/ }).scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollTo(0, 1200));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  await shot(page, '16-soan-cuon-thanh-dinh');

  await nav(page, 'Task Form');
  await shot(page, '17-task-form');
  await page.getByRole('button', { name: 'Sửa Chọn · ma trận' }).click();
  await expect(page.locator('.preview__phone > *').nth(1)).toBeVisible();
  await shot(page, '18-task-form-soan');
  await nav(page, 'Nội dung phụ');
  await shot(page, '19-noi-dung-phu');
  await nav(page, 'Cấu hình');
  await shot(page, '20-cau-hinh-dich-vu');
  await page.getByRole('button', { name: 'Câu Coach chung' }).click();
  await shot(page, '21-cau-hinh-cau-coach');
  await page.getByRole('button', { name: 'Tin Zalo' }).click();
  await shot(page, '22-cau-hinh-tin-zalo');
  await nav(page, 'Giám sát');
  await shot(page, '23-giam-sat-bao-loi');
  await page.getByRole('button', { name: 'Nhật ký thao tác' }).click();
  await shot(page, '24-giam-sat-nhat-ky');

  // Máy tính bảng.
  await page.setViewportSize({ width: 768, height: 1024 });
  await narrowNav(page, 'Tài khoản');
  await shot(page, '25-768-tai-khoan');
  await narrowNav(page, 'Kho Task');
  await shot(page, '26-768-kho-task');
  await page.getByRole('button', { name: 'Soạn 60113' }).click();
  await expect(page.locator('.editor__form')).toBeVisible();
  await shot(page, '27-768-soan-bai');
  for (const [name, file] of [['Lớp học', '28a-768-lop-hoc'], ['Task Form', '28b-768-task-form'], ['Nội dung phụ', '28c-768-noi-dung-phu'], ['Cấu hình', '28d-768-cau-hinh'], ['Giám sát', '28e-768-giam-sat']] as const) {
    await narrowNav(page, name);
    await shot(page, file);
  }

  // Màn hẹp.
  await page.setViewportSize({ width: 375, height: 812 });
  await narrowNav(page, 'Tài khoản');
  await shot(page, '30-hep-tai-khoan');
  await page.getByRole('button', { name: 'Mở menu công cụ' }).click();
  await shot(page, '31-hep-menu-cong-cu');
  await page.keyboard.press('Escape');
  await narrowNav(page, 'Lớp học');
  await shot(page, '32-hep-lop-hoc');
  await page.getByRole('button', { name: 'Mở lớp 6A ảnh' }).click();
  await shot(page, '32b-hep-mot-lop');
  await narrowNav(page, 'Kho Task');
  await shot(page, '33-hep-kho-task');
  await page.getByRole('button', { name: 'Soạn 60113' }).click();
  await expect(page.locator('.editor__form')).toBeVisible();
  await shot(page, '34-hep-soan-bai');
  await narrowNav(page, 'Task Form');
  await shot(page, '35-hep-task-form');
  await narrowNav(page, 'Nội dung phụ');
  await shot(page, '36-hep-noi-dung-phu');
  await narrowNav(page, 'Cấu hình');
  await shot(page, '37-hep-cau-hinh');
  await narrowNav(page, 'Giám sát');
  await shot(page, '38-hep-giam-sat');
  await page.context().close();
});
