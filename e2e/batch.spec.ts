// Đổi đáp án ở bài Chọn ngân hàng (60112) và bài Cả bài của GĐ2 trên khổ 375×812: Sắp xếp theo nhãn (60144, 60164), Điền chỗ trống (60131).
// Làm sai rồi sửa, đo mép card và cỡ nút, dò mạng không lộ đáp án, axe (Kế hoạch v2 12.2.5).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { loadContent } from '../tools/lib/content';
import { E2E } from './accounts';
import { ALLOWED, CHOOSE, ORDER_CODES, axe, buttonHeights, firstAnswers, gapToComposer, lastTask, listenThrough, login, pick, send, sniff } from './helpers';

interface Doc {
  code: string;
  body: {
    groups?: { name?: string; labels: string[]; key: string[]; fixedFirst?: boolean; sentences: Record<string, string> }[];
    items?: { accept: string[][] }[];
    fullLines?: string[];
  };
}
const doc = (code: string) => loadContent().find((f) => (f.data as unknown as Doc).code === code)?.data as unknown as Doc;

/** Mép card cách ô nhập 26px khi card nằm gọn trong khung; mọi nút đúng bậc; axe sạch. */
async function measure(page: Page, card: Locator) {
  const view = (await page.locator('.chat').boundingBox())?.height ?? 0;
  if (((await card.boundingBox())?.height ?? 0) < view - 26) {
    await expect.poll(async () => Math.abs((await gapToComposer(page, card)) - 26)).toBeLessThanOrEqual(1);
  }
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), `${b.h}px ${b.what}`).toBe(true);
  await axe(page);
}

/** Trước card kết thúc không phản hồi nào có trường riêng hay câu đầy đủ. */
function noSecrets(bodies: { url: string; text: string }[], secrets: string[]) {
  const before = bodies.filter((b) => !b.text.includes('"finish":{'));
  expect(before.length).toBeGreaterThan(2);
  for (const b of before) {
    expect(b.text).not.toMatch(/"(key|h|accept|sentences|placeHints|fullLines|fullLine|why)"\s*:/);
    for (const s of secrets) expect(b.text, `${b.url} lộ "${s}"`).not.toContain(s);
  }
}

test('60112: bài ghép ngân hàng 1–1 đã điền đủ ô vẫn hoán đổi được đáp án trước khi nộp', async ({ page }) => {
  const d = CHOOSE.find((x) => x.code === '60112') as (typeof CHOOSE)[number];
  const keys = (d.body.items ?? []).map((x) => x.key);
  const { answers, wrong } = firstAnswers(d);
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, d.code);
  const task = lastTask(page);
  await expect(task).toBeVisible();
  await listenThrough(task);
  const work = task.getByTestId('work-card');
  for (const [i, a] of answers.entries()) await pick(work, d, i, a);
  const h0 = (await work.boundingBox())?.height;

  // Lấy chữ đang ở ô khác: ô đó thành trống và được chọn, Submit nhắc còn thiếu; điền nốt thì đúng hết.
  const [one, two] = wrong as [number, number];
  await pick(work, d, one, keys[one] as string);
  const freed = work.locator('.g-strip .g-cell').nth(two);
  await expect(freed).toHaveAttribute('aria-current', 'true');
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(work.locator('.g-submit')).toHaveText(`Answer all ${keys.length} items first`);
  expect((await work.boundingBox())?.height).toBe(h0);
  await measure(page, work);
  await pick(work, d, two, keys[two] as string);
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(task.getByTestId('finish-card')).toContainText('Perfect');
});

for (const code of ORDER_CODES) {
  test(`${code}: sắp xếp theo nhãn, sai ba vị trí rồi sửa`, async ({ page }) => {
    const groups = doc(code).body.groups ?? [];
    const bodies = sniff(page);
    await login(page, E2E.student.username, E2E.student.password);
    await send(page, code);
    const task = lastTask(page);
    const work = task.getByTestId('work-card');
    await expect(work).toBeVisible();
    await measure(page, work);

    const h0 = (await work.boundingBox())?.height;
    await work.getByRole('button', { name: 'Submit' }).click();
    await expect(work.locator('.g-submit')).toHaveText('Fill all places first');
    expect((await work.boundingBox())?.height).toBe(h0);

    // Dãy đầu xoay vòng ba vị trí đầu tiên phải điền (đổi chỗ hai thì lúc sửa chỉ còn một nhãn); các dãy sau đúng.
    const rows = groups.map((g) => (g.fixedFirst ? g.key.slice(1) : [...g.key]));
    const right = [...(rows[0] ?? [])];
    (rows[0] as string[]).splice(0, 3, right[1] as string, right[2] as string, right[0] as string);
    for (const [g, row] of rows.entries()) for (const l of row) await work.locator('.t-seq').nth(g).locator('.g-option').getByText(l, { exact: true }).click();
    expect((await work.boundingBox())?.height).toBe(h0);
    await work.getByRole('button', { name: 'Submit' }).click();

    const fix = task.getByTestId('try-again-card');
    const first = groups[0]?.fixedFirst ? 2 : 1;
    const name = groups[0]?.name ? `${groups[0].name} · ` : '';
    await expect(fix.locator('.g-card__aside')).toHaveText(`${name}Place ${first} · 1 of 3`);
    await measure(page, fix);
    // Một lần sửa sai: gợi ý đổi, nhãn vừa thử bị khóa.
    const wrong = fix.locator('.g-option:not([disabled])').filter({ hasNotText: new RegExp(`^${right[0]}$`) }).first();
    const tried = (await wrong.textContent()) as string;
    await wrong.click({ timeout: 5000 });
    await expect(fix.getByText('Not yet.')).toBeVisible();
    await expect(fix.locator('.g-option').getByText(tried, { exact: true }).locator('..')).toBeDisabled();
    await expect(fix.getByRole('button', { name: 'Tiếng Việt' })).toBeVisible();
    await measure(page, fix);
    await fix.locator('.g-option').getByText(right[0] as string, { exact: true }).click();
    for (const k of [1, 2]) {
      await expect(fix.locator('.g-card__aside')).toHaveText(`${name}Place ${first + k} · ${k + 1} of 3`);
      await fix.locator('.g-option').getByText(right[k] as string, { exact: true }).click();
    }

    const finish = task.getByTestId('finish-card');
    const total = rows.flat().length;
    await expect(finish).toContainText(`${total - 3} of ${total} on the first try`);
    await finish.getByRole('button', { name: 'See details' }).click();
    // Mỗi dãy: tên dãy (nếu có), dòng Order, rồi các câu theo đúng thứ tự (Spec 8.2).
    for (const [i, g] of groups.entries()) {
      const box = finish.locator('.t-group').nth(i);
      if (g.name) await expect(box.getByRole('heading')).toHaveText(g.name);
      await expect(box.locator('.t-group__order')).toContainText(`Order ${g.key.join(' – ')}`);
      await expect(box.locator('.t-tag')).toHaveText(i === 0 ? /^\d+th try/ : /^1st try/);
      await expect(box.locator('.t-details__line')).toHaveText(g.key.map((k) => g.sentences[k] as string));
    }
    for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), `${b.h}px ${b.what}`).toBe(true);
    await axe(page);
    noSecrets(bodies, groups.flatMap((g) => Object.values(g.sentences)));
  });
}

test('60131: điền chỗ trống, sửa bằng gõ + Submit, lần sửa thứ 3 nhắc mở sách', async ({ page }) => {
  const d = doc('60131');
  const keys = (d.body.items ?? []).map((i) => i.accept.map((a) => a[0] as string));
  const bodies = sniff(page);
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, '60131');
  const task = lastTask(page);
  const work = task.getByTestId('work-card');
  await expect(work).toBeVisible();
  await measure(page, work);
  const h0 = (await work.boundingBox())?.height;
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(work.locator('.g-submit')).toHaveText('Fill in every blank first');
  expect((await work.boundingBox())?.height).toBe(h0);

  const boxes = work.getByRole('textbox');
  const flat = keys.flat();
  await expect(boxes).toHaveCount(flat.length);
  await boxes.first().click();
  // Gõ liền bằng bàn phím, Enter sang ô kế. Câu 2 sai.
  for (const [i, k] of flat.entries()) {
    await page.keyboard.type(i === 1 ? 'go' : k);
    await page.keyboard.press('Enter');
  }
  await work.getByRole('button', { name: 'Submit' }).click();

  const fix = task.getByTestId('try-again-card');
  await expect(fix.locator('.g-card__aside')).toHaveText('Item 2');
  await measure(page, fix);
  const book = fix.getByText('Open your book and read this part again.');
  for (const [i, w] of ['going', 'gos'].entries()) {
    await fix.getByRole('textbox').fill(w);
    await fix.getByRole('button', { name: 'Submit' }).click();
    await expect(fix.locator('.g-hint__count')).toHaveText(`${i + 2}/3`);
    await expect(book).toHaveCount(i);
  }
  await measure(page, fix);
  await fix.getByRole('textbox').fill(' GOES. ');
  await fix.getByRole('button', { name: 'Submit' }).click();
  const finish = task.getByTestId('finish-card');
  await expect(finish).toContainText('7 of 8 on the first try');
  await finish.getByRole('button', { name: 'See details' }).click();
  await expect(finish).toContainText('My brother goes to school by bus.');
  await expect(finish).toContainText('4th try');
  noSecrets(bodies, d.body.fullLines ?? []);
});

test('60131: khung thấp như khi mở bàn phím ảo, ô đang gõ vẫn nằm trong vùng thấy được', async ({ page }) => {
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, '60131');
  const work = lastTask(page).getByTestId('work-card');
  await expect(work).toBeVisible();
  for (const i of [0, 9]) {
    await page.setViewportSize({ width: 375, height: 812 });
    const box = work.getByRole('textbox').nth(i);
    await box.click();
    await page.setViewportSize({ width: 375, height: 460 });
    await expect
      .poll(async () => {
        const b = await box.boundingBox();
        const v = await page.locator('.chat').boundingBox();
        return Boolean(b && v && b.y >= v.y && b.y + b.height <= v.y + v.height);
      })
      .toBe(true);
  }
});

test('60131: đã cuộn lên một chút rồi chạm ô, bàn phím ảo mở ra thì ô đó vẫn thấy được', async ({ page }) => {
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, '60131');
  const work = lastTask(page).getByTestId('work-card');
  await expect(work).toBeVisible();
  await measure(page, work);
  const chat = page.locator('.chat');
  await chat.evaluate((el) => el.scrollBy(0, -60));
  const box = work.getByRole('textbox').nth(6);
  await box.click();
  await page.setViewportSize({ width: 375, height: 460 });
  await expect
    .poll(async () => {
      const b = await box.boundingBox();
      const v = await chat.boundingBox();
      return Boolean(b && v && b.y >= v.y && b.y + b.height <= v.y + v.height);
    })
    .toBe(true);
});

test('card mới hiện trùng lúc có sự kiện cuộn thì vẫn neo đáy', async ({ page }) => {
  await login(page, E2E.student.username, E2E.student.password);
  await expect(page.getByRole('textbox', { name: 'Ask your Coach…' })).toBeVisible();
  // Máy chậm: sự kiện cuộn cũ chạy sau khi React thêm card, trước ResizeObserver.
  await page.evaluate(() => {
    const chat = document.querySelector('.chat') as HTMLElement;
    new MutationObserver(() => chat.dispatchEvent(new Event('scroll'))).observe(chat, { childList: true, subtree: true });
  });
  await send(page, '60131');
  await expect(lastTask(page)).toBeVisible();
  await expect.poll(async () => Math.abs((await gapToComposer(page, lastTask(page))) - 26)).toBeLessThanOrEqual(1);
});

test('Reset và Switch ở bài Sắp xếp và Điền chỗ trống', async ({ page }) => {
  const g = doc('60164').body.groups?.[0];
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, '60164');
  const work = page.getByTestId('work-card');
  for (const l of g?.key.slice(1) ?? []) await work.locator('.g-option').getByText(l, { exact: true }).click();
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(lastTask(page).getByTestId('finish-card')).toContainText('Perfect');
  await lastTask(page).getByRole('button', { name: 'Reset' }).click();
  // Làm lại từ đầu: ô trống hết, Submit nhắc còn thiếu.
  await expect(work).toHaveCount(1);
  await work.getByRole('button', { name: 'Submit' }).click();
  await expect(work.locator('.g-submit')).toHaveText('Fill all places first');
  await send(page, '60131');
  await page.getByRole('button', { name: 'Switch' }).click();
  await expect(page.getByText('60164 · not finished')).toBeVisible();
  await work.getByRole('textbox').first().fill('go');
  await send(page, '60164');
  await page.getByRole('button', { name: 'Keep going' }).last().click();
  await expect(work.getByRole('textbox').first()).toHaveValue('go');
});
