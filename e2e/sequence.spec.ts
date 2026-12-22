// Khuôn Từng đơn vị trên khổ 375×812 (60133, 60134, 60163, 60174): làm sai rồi sửa ngay trong card, xem lại,
// đổi Speak/Type, Speak bằng micro (chữ nghe được còn giả lập). Đo mép card 26px và cỡ nút ở mọi bước, dò mạng, axe (Kế hoạch v2 12.2.5).
import { expect, test, type Locator, type Page } from '@playwright/test';
import { loadContent } from '../tools/lib/content';
import { E2E } from './accounts';
import { ALLOWED, SEQUENCE_CODES, axe, buttonHeights, gapToComposer, lastTask, login, send, sniff } from './helpers';

interface Doc {
  code: string;
  body: { items: { key?: string; accept?: string[]; why?: string }[] };
}
const itemsOf = (code: string) => {
  const d = loadContent().find((f) => (f.data as unknown as Doc).code === code)?.data as unknown as Doc;
  return d.body.items.map((it) => ({ all: [...(it.key ? [it.key] : []), ...(it.accept ?? [])], why: it.why ?? '' }));
};

/** Mép dưới card cách ô nhập 26px (card luôn thấp hơn khung) và mọi nút đúng bậc. */
async function settled(page: Page, card: Locator) {
  await expect.poll(async () => Math.abs((await gapToComposer(page, card)) - 26)).toBeLessThanOrEqual(1);
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), `${b.h}px ${b.what}`).toBe(true);
}

async function open(page: Page, code: string) {
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, code);
  const task = lastTask(page);
  const card = task.getByTestId('unit-card');
  await expect(card).toBeVisible();
  return { task, card };
}

/** Thu 1 giây bằng micro (bản thu dưới 0,3 giây bị coi là không nghe thấy). */
async function take(card: Locator, start = 'Record') {
  await card.getByRole('button', { name: start }).click();
  await expect(card.getByText('1 sec · tap to stop')).toBeVisible();
  await card.getByRole('button', { name: 'Stop' }).click();
}

/** Ghi âm rồi gõ câu vừa nói vào ô You said (chuyển giọng nói thành chữ còn giả lập). */
async function say(card: Locator, text: string) {
  await take(card);
  const said = card.getByRole('textbox', { name: 'You said' });
  await expect(said).toHaveValue('');
  await said.fill(text);
}

for (const code of SEQUENCE_CODES) {
  test(`${code}: gõ từng câu, câu 2 sai rồi sửa, xem lại, card kết thúc`, async ({ page }) => {
    const items = itemsOf(code);
    const bodies = sniff(page);
    const { task, card } = await open(page, code);
    await expect(card.getByText('Tap to record')).toBeVisible();
    await card.getByRole('button', { name: 'Type' }).click();
    const cell = (n: number) => card.locator('.g-strip .g-cell').nth(n - 1);
    const field = card.locator('.t-entry input');
    const submit = card.getByRole('button', { name: 'Submit' });
    await settled(page, card);
    await axe(page);

    for (const [i, it] of items.entries()) {
      await expect(card.locator('.g-card__title')).toHaveText(`Sentence ${i + 1}`);
      await expect(card.locator('.g-card__aside')).toHaveText(`${i + 1}/${items.length}`);
      if (i + 1 < items.length) await expect(cell(i + 2)).toBeDisabled();
      if (i === 1) {
        await field.fill('I like it');
        await submit.click();
        await expect(card.locator('.g-hint__count')).toHaveText('1/3');
        await expect(card.getByText('Not yet.')).toBeVisible();
        await settled(page, card);
        await axe(page);
        // Đang sửa: xem lại câu 1 rồi quay về, chữ và gợi ý còn nguyên.
        await cell(1).click();
        await expect(card).toContainText(items[0]?.all.at(-1) as string);
        await expect(field).toBeHidden();
        await settled(page, card);
        await axe(page);
        await cell(2).click();
        await expect(field).toHaveValue('I like it');
        await settled(page, card);
        await expect(card.locator('.g-hint__count')).toHaveText('1/3');
      }
      await field.fill(it.all.at(-1) as string);
      await field.press('Enter');
      await expect(card.getByText('✓ Correct')).toBeVisible();
    }

    const finish = task.getByTestId('finish-card');
    await expect(finish).toContainText(`${items.length - 1} of ${items.length} on the first try`);
    await expect(card).toContainText('Tap a number to look back at your answers.');
    // Sau câu cuối: tin mới nhất (lời Coach dưới card kết thúc) vẫn cách ô nhập 26px.
    const newest = page.locator('.chat__inner > *').last();
    await expect(page.getByText('Ready for the next one?')).toBeVisible();
    await settled(page, newest);
    await axe(page);
    await cell(items.length).click();
    await expect(card).toContainText(items.at(-1)?.all.at(-1) as string);
    // Đổi câu xem lại: đang ở đáy thì tin mới nhất vẫn cách ô nhập 26px; đã cuộn lên thì thanh ô đứng yên dưới ngón tay.
    await cell(2).scrollIntoViewIfNeeded();
    const pinned = Math.abs((await gapToComposer(page, newest)) - 26) <= 1;
    const y0 = (await cell(2).boundingBox())?.y as number;
    await cell(2).click();
    await expect(card).toContainText('2nd try ✓');
    if (pinned) await settled(page, newest);
    else {
      await page.waitForTimeout(300);
      expect(Math.abs(((await cell(2).boundingBox())?.y as number) - y0)).toBeLessThanOrEqual(1);
    }
    // See details: câu đúng theo sách, lời giải thích ngay dưới câu đó (Q4 của GĐ2), nhãn lượt.
    await finish.getByRole('button', { name: 'See details' }).click();
    for (const [i, it] of items.entries()) {
      const row = finish.locator('.t-details li').nth(i);
      await expect(row).toContainText(it.all[0] as string);
      await expect(row.locator('.t-details__why')).toHaveText(it.why.replace(/<[^>]+>/g, ''));
      await expect(row.locator('.t-tag')).toHaveText(i === 1 ? /^2nd try/ : /^1st try/);
    }
    for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), `${b.h}px ${b.what}`).toBe(true);
    await axe(page);

    // Trước card kết thúc: không có trường riêng, không có câu đúng nào.
    const before = bodies.filter((b) => !b.text.includes('"finish":{'));
    expect(before.length).toBeGreaterThan(items.length);
    for (const b of before) {
      expect(b.text).not.toMatch(/"(key|h|accept|sentences|fullLines|fullLine|why|pieces)"\s*:/);
      for (const s of items.flatMap((it) => it.all)) expect(b.text, `${b.url} lộ "${s}"`).not.toContain(s);
    }
  });

  test(`${code}: chạy trọn bằng Speak, mép card đứng yên ở từng bước`, async ({ page }) => {
    const items = itemsOf(code);
    const { task, card } = await open(page, code);
    for (const [i, it] of items.entries()) {
      await expect(card.locator('.g-card__title')).toHaveText(`Sentence ${i + 1}`);
      await settled(page, card);
      await say(card, it.all[0] as string);
      await settled(page, card);
      await card.getByRole('button', { name: "That's right" }).click();
    }
    await expect(task.getByTestId('finish-card')).toContainText('Perfect');
  });
}

test('60133 bằng Speak: You said trống, chỉ chấm sau That’s right, sai thì sửa trong ô, Again thu lại, đổi cách nhập không mất bước sửa', async ({ page }) => {
  const items = itemsOf('60133');
  const units: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/unit')) units.push(r.postData() ?? '');
  });
  const { task, card } = await open(page, '60133');
  await settled(page, card);
  await card.getByRole('button', { name: 'Record' }).click();
  await expect(card.getByText('1 sec · tap to stop')).toBeVisible();
  await settled(page, card);
  await axe(page);
  await card.getByRole('button', { name: 'Stop' }).click();
  await expect(card.getByText('Converting…')).toBeVisible();
  const said = card.getByRole('textbox', { name: 'You said' });
  await expect(said).toHaveValue('');
  const right = card.getByRole('button', { name: "That's right" });
  await expect(right).toBeDisabled();
  await said.fill('I do my homework');
  await settled(page, card);
  await axe(page);
  expect(units).toHaveLength(0);
  await right.click();
  await expect(card.locator('.g-hint__count')).toHaveText('1/3');
  await expect(said).toHaveValue('I do my homework');
  await settled(page, card);
  await axe(page);

  await card.getByRole('button', { name: 'Type' }).click();
  await expect(card.locator('.g-hint__count')).toHaveText('1/3');
  await settled(page, card);
  await card.getByRole('button', { name: 'Speak' }).click();
  await expect(said).toHaveValue('I do my homework');
  await take(card, 'Again');
  await expect(said).toHaveValue('');
  await said.fill(items[0]?.all[0] as string);
  await right.click();
  for (const [i, it] of items.slice(1).entries()) {
    await expect(card.locator('.g-card__title')).toHaveText(`Sentence ${i + 2}`);
    await say(card, it.all[0] as string);
    await right.click();
  }
  await expect(task.getByTestId('finish-card')).toContainText('3 of 4 on the first try');
  expect(units.every((u) => u.includes('"mode":"speak"'))).toBe(true);
});

test('Reset và Switch ở bài Từng đơn vị; cách nhập được nhớ', async ({ page }) => {
  const items = itemsOf('60163');
  const { task, card } = await open(page, '60163');
  await card.getByRole('button', { name: 'Type' }).click();
  for (const [i, it] of items.entries()) {
    await expect(card.locator('.g-card__title')).toHaveText(`Sentence ${i + 1}`);
    await card.locator('.t-entry input').fill(it.all[0] as string);
    await card.locator('.t-entry input').press('Enter');
  }
  await expect(task.getByTestId('finish-card')).toContainText('Perfect');
  await task.getByRole('button', { name: 'Reset' }).click();
  const again = page.getByTestId('unit-card');
  await expect(again).toHaveCount(1);
  await expect(again.locator('.g-card__title')).toHaveText('Sentence 1');
  await expect(again.locator('.t-entry input')).toHaveValue('');
  await send(page, '60174');
  await page.getByRole('button', { name: 'Switch' }).click();
  await expect(page.getByText('60163 · not finished')).toBeVisible();
  await expect(page.getByTestId('unit-card')).toHaveCount(1);
});
