// Luồng học sinh trên khổ 375×812 (Kế hoạch v2 12.1.3 mục 1, 3, 4).
import { expect, test } from '@playwright/test';
import { loadContent } from '../tools/lib/content';
import { E2E } from './accounts';
import { BLANKS_CODES, CHOOSE, FORM_CODES, ORDER_CODES, PARA_CODES, REPEAT_CODES, SEQUENCE_CODES, SOFT_CODES, STUDENT, TALK_CODES, WRITE_CODES, firstAnswers, lastTask, listenThrough, login, pick, repair, secretsOf, send, sniff } from './helpers';

test('đủ 23 mã Chọn chạy trọn: mở mã, nộp, sửa theo bậc thang, card kết thúc; không phản hồi nào trước card kết thúc chứa đáp án', async ({ page }) => {
  test.setTimeout(600_000);
  expect(CHOOSE).toHaveLength(23);
  // E2E_CODES=60111,60112 để chạy riêng vài mã khi gỡ lỗi.
  const only = process.env.E2E_CODES?.split(',');
  const bodies = sniff(page);
  await login(page, E2E.student.username, E2E.student.password);
  await expect(page.getByText(`Hi ${E2E.student.fullName}!`, { exact: false })).toBeVisible();

  for (const d of CHOOSE.filter((x) => !only || only.includes(x.code))) {
    await test.step(d.code, async () => {
      const from = bodies.length;
      await send(page, d.code);
      const task = lastTask(page);
      await expect(task).toBeVisible();
      if (d.form === 'choose.noKey') {
        await task.getByRole('button', { name: d.body.options?.[0] as string }).click();
        await task.getByRole('button', { name: 'Save my choice' }).click();
        await expect(task.getByTestId('finish-card')).toContainText('Saved!');
        return;
      }
      await listenThrough(task);
      const work = task.getByTestId('work-card');
      const { answers, wrong } = firstAnswers(d);
      for (const [i, a] of answers.entries()) await pick(work, d, i, a);
      await work.getByRole('button', { name: 'Submit' }).click();
      const keys = (d.body.items ?? []).map((x) => x.key);
      for (let guard = 0; guard < 10; guard++) {
        const finish = task.getByTestId('finish-card');
        const tryAgain = task.getByTestId('try-again-card');
        await expect(finish.or(tryAgain)).toBeVisible();
        if (await finish.isVisible()) break;
        const aside = (await tryAgain.locator('.g-card__aside').textContent()) ?? '';
        const item = Number(/Item (\d+)/.exec(aside)?.[1]) - 1;
        await repair(tryAgain, d, item, keys[item] as string);
        // Đúng thì card giữ "✓ Correct" khoảng 0,65 giây rồi sang câu kế (hoặc card kết thúc).
        await expect(finish.or(tryAgain.getByText('✓ Correct'))).toBeVisible();
        await expect(tryAgain.getByText('✓ Correct')).toBeHidden();
      }
      const finish = task.getByTestId('finish-card');
      await expect(finish).toContainText(`${d.code} complete`);
      await expect(finish).toContainText(wrong.length ? `${keys.length - wrong.length} of ${keys.length} on the first try` : 'Perfect');
      // Dò mạng: phản hồi của mã này trước khi có card kết thúc không chứa câu đầy đủ hay script.
      const before = bodies.slice(from).filter((b) => !b.text.includes('"finish":{') && !b.text.includes('"kind":"scored"'));
      for (const b of before) {
        expect(b.text).not.toMatch(/"(key|h|accept|sentences|fullLines|fullLine|why|script|sim)"\s*:/);
        for (const s of secretsOf(d)) expect(b.text, `${b.url} lộ "${s}"`).not.toContain(s);
      }
    });
  }
  expect(await page.getByText(/show answer/i).count()).toBe(0);
});

test('App mở được đủ 47 mã, mã nào cũng có bài e2e chạy trọn', async ({ page }) => {
  await login(page, E2E.student.username, E2E.student.password);
  await expect(page.getByRole('textbox', { name: 'Ask your Coach…' })).toBeVisible();
  const all = loadContent().map((f) => (f.data as unknown as { code: string }).code);
  const opened = await page.evaluate(async (codes) => {
    const out: string[] = [];
    for (const c of codes) {
      const r = await fetch(`/api/tasks/${c}`);
      const body = (await r.json()) as { status?: string };
      if (r.ok && body.status !== 'later') out.push(c);
    }
    return out;
  }, all);
  expect(opened.sort()).toEqual([...CHOOSE.map((d) => d.code), ...ORDER_CODES, ...BLANKS_CODES, ...SEQUENCE_CODES, ...REPEAT_CODES, ...SOFT_CODES, ...WRITE_CODES, ...PARA_CODES, ...FORM_CODES, ...TALK_CODES].sort());
  expect(opened).toHaveLength(47);
});

test('đăng nhập sai 5 lần thì khóa, kể cả khi lần sau đúng mật khẩu', async ({ page }) => {
  for (let i = 0; i < 5; i++) {
    await login(page, E2E.locked.username, 'sai-mat-khau');
    await expect(page.getByText('Wrong username or password.')).toBeVisible();
  }
  await login(page, E2E.locked.username, E2E.locked.password);
  await expect(page.getByText(/Too many tries/)).toBeVisible();
});

test('mật khẩu tạm: phải đổi trước khi vào chat', async ({ page }) => {
  await login(page, E2E.fresh.username, E2E.fresh.password);
  await expect(page.getByRole('heading', { name: 'New password' })).toBeVisible();
  await page.getByLabel('Temporary password').fill(E2E.fresh.password);
  await page.getByLabel('New password', { exact: true }).fill(E2E.fresh.next);
  await page.getByLabel('New password again').fill(E2E.fresh.next);
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByRole('textbox', { name: 'Ask your Coach…' })).toBeVisible();
});

test('chưa đăng nhập không mở được bài; API học sinh không gọi được API Admin', async ({ page, request }) => {
  expect((await request.get(`${STUDENT}/api/tasks/60113`)).status()).toBe(401);
  await login(page, E2E.student.username, E2E.student.password);
  await expect(page.getByRole('textbox', { name: 'Ask your Coach…' })).toBeVisible();
  const status = await page.evaluate(async () => (await fetch('/api/admin/accounts')).status);
  expect(status).toBe(403);
});

test('Switch khi đang làm dở; Reset ở card kết thúc; mã kế tiếp; keypad 3 số cuối', async ({ page }) => {
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, '113');
  await expect(lastTask(page).getByTestId('work-card')).toBeVisible();
  await send(page, '122');
  await page.getByRole('button', { name: 'Keep going' }).click();
  await expect(lastTask(page).getByTestId('work-card')).toBeVisible();
  await send(page, '122');
  await page.getByRole('button', { name: 'Switch' }).last().click();
  await expect(page.getByText('60113 · not finished')).toBeVisible();
  const d = CHOOSE.find((x) => x.code === '60122');
  const work = lastTask(page).getByTestId('work-card');
  for (const [i, it] of (d?.body.items ?? []).entries()) await pick(work, d as never, i, it.key);
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(lastTask(page).getByTestId('finish-card')).toContainText('Perfect');
  await expect(page.getByText('Ready for the next one?')).toBeVisible();
  await lastTask(page).getByRole('button', { name: 'Reset' }).click();
  await expect(lastTask(page).getByTestId('work-card')).toBeVisible();
  await page.getByRole('button', { name: 'Enter code' }).first().click();
  for (const k of ['1', '3', '2']) await page.locator('.g-keypad').getByRole('button', { name: k, exact: true }).click();
  await expect(page.locator('.g-keypad__title')).toContainText('Present simple');
  await page.locator('.g-keypad').getByRole('button', { name: 'Open' }).click();
  await expect(page.getByText('Leave 60122 and open 60132?')).toBeVisible();
});

test('gõ chữ: Coach nhắc mã; mã báo cáo: card báo cáo; Unit chưa có thì nhắc', async ({ page }) => {
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, 'Can you help me?');
  await expect(page.getByText(/Right now I can open tasks by their code/)).toBeVisible();
  await send(page, '60110');
  await expect(page.getByTestId('report-card').getByText(/of 6 tasks done/)).toBeVisible();
  await send(page, '69900');
  await expect(page.getByText(/mã Lesson tận cùng bằng 0/)).toBeVisible();
});
