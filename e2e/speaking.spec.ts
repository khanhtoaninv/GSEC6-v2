// Nói theo mẫu (60124–60126) và Hỏi–đáp (60145, 60146) trên khổ 375×812 (Kế hoạch v2 12.3 bước 3.7, 3.8): chạy trọn,
// đọc lại, Move on, xem lại; đo mép card 26px, cỡ nút, axe; dò mạng để chữ luyện đọc và câu mẫu không lộ sớm.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { loadContent } from '../tools/lib/content';
import { E2E } from './accounts';
import { ALLOWED, REPEAT_CODES, axe, buttonHeights, gapToComposer, lastTask, login, send, sniff, noOverflow } from './helpers';

const bodyOf = <T>(code: string) => (loadContent().find((f) => (f.data as { code: string }).code === code)?.data as { body: T }).body;

async function settled(page: Page, card: Locator) {
  await expect.poll(async () => Math.abs((await gapToComposer(page, card)) - 26)).toBeLessThanOrEqual(1);
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), `${b.h}px ${b.what}`).toBe(true);
}
/** Không có gì tràn ngang khỏi card. */

async function open(page: Page, code: string) {
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, code);
  const task = lastTask(page);
  const card = task.getByTestId('unit-card');
  await expect(card).toBeVisible();
  return { task, card };
}

/** Đọc 1 giây rồi dừng, đợi chấm xong. */
async function read(page: Page, card: Locator) {
  const res = page.waitForResponse((r) => r.url().includes('/read?'));
  await card.getByRole('button', { name: 'Record', exact: true }).click();
  await expect(card.getByText('1 sec · tap to stop')).toBeVisible();
  await card.getByRole('button', { name: 'Stop' }).click();
  return (await (await res).json()) as { ok: boolean; score: number };
}

for (const code of REPEAT_CODES) {
  test(`${code}: đọc trọn, đọc lại khi chưa đạt, xem lại điểm`, async ({ page }) => {
    test.slow();
    const { unitName, units } = bodyOf<{ unitName: string; units: { text: string }[] }>(code);
    const noun = unitName.toLowerCase();
    const bodies = sniff(page);
    const { task, card } = await open(page, code);
    const model = task.getByTestId('model-card');
    await expect(model).toContainText('Listen to the model');
    await expect(card).toContainText(`Read ${noun} 1 from your book.`);
    await expect(card).toContainText('Focus on /ɑː/ and /ʌ/.');
    await settled(page, card);
    await axe(page);
    // Nghe mẫu tự do: cả bài rồi một đơn vị; bấm mic thì bài nghe dừng.
    await model.getByRole('button', { name: `${noun} 2`, exact: true }).click();
    let failed = false;
    for (let i = 0; i < units.length; i++) {
      await expect(card.locator('.g-card__title')).toHaveText(`${unitName} ${i + 1}`);
      let r = await read(page, card);
      if (!r.ok) {
        await expect(card.getByText('Not yet.')).toBeVisible();
        await expect(card.getByRole('img', { name: `Score ${r.score}/100` })).toBeVisible();
        if (!failed) {
          await expect(card.locator('.g-hint__count')).toHaveText('1/3');
          await settled(page, card);
          await noOverflow(card);
          await axe(page);
          failed = true;
        }
        r = await read(page, card);
      }
      expect(r.ok).toBe(true);
    }
    expect(failed).toBe(true);
    const finish = task.getByTestId('finish-card');
    await expect(finish).toContainText(/Average score \d+\/100 · simulated/);
    await expect(card).toContainText('Tap a number to look back at your scores.');
    await noOverflow(card);
    await card.locator('.g-strip .g-cell').first().click();
    await expect(card).toContainText(/Score \d+\/100/);
    await finish.getByRole('button', { name: 'See details' }).click();
    await expect(finish.getByRole('button', { name: 'Script' })).toHaveCount(0);
    for (const [i, u] of units.entries()) await expect(finish.locator('.t-details li').nth(i)).toContainText(u.text);
    await axe(page);

    const before = bodies.filter((b) => !b.text.includes('"finish":{'));
    expect(before.length).toBeGreaterThan(units.length);
    for (const b of before) {
      expect(b.text).not.toMatch(/"(text|sim|tips|sounds|fullLine)"\s*:/);
      if (code !== '60124') for (const u of units) expect(b.text, `${b.url} lộ "${u.text}"`).not.toContain(u.text);
    }
  });
}

test('60125: dịch vụ chấm lỗi thì báo rõ, Move on ngay; ba lần chưa đạt thì có Move on; micro bị chặn cũng đi tiếp được', async ({ page, context }) => {
  const { task, card } = await open(page, '60125');
  await page.route('**/read?*', (r) => r.fulfill({ status: 503, json: { error: 'service_down' } }), { times: 1 });
  await card.getByRole('button', { name: 'Record', exact: true }).click();
  await expect(card.getByText('1 sec · tap to stop')).toBeVisible();
  await card.getByRole('button', { name: 'Stop' }).click();
  await expect(card.getByText('Scoring is not working right now.')).toBeVisible();
  await settled(page, card);
  await axe(page);
  await card.getByRole('button', { name: 'Move on' }).click();
  await expect(card.locator('.g-card__title')).toHaveText('Sentence 2');
  // Máy chủ giả báo chưa đạt ba lần: nút Move on chỉ hiện cùng gợi ý 3/3.
  let n = 1;
  await page.route('**/read?*', (r) => {
    n++;
    return r.fulfill({ json: { ok: false, item: 1, score: 50 + n, label: null, step: { item: 1, n: 2, tryNo: n, hint: `Hint ${n - 1}`, vi: null, exit: n >= 4 }, finish: null, simulated: true } });
  });
  for (const k of [1, 2, 3]) {
    await expect(card.getByRole('button', { name: 'Move on' })).toHaveCount(0);
    await read(page, card);
    await expect(card.locator('.g-hint__count')).toHaveText(`${k}/3`);
  }
  await expect(card.getByRole('button', { name: 'Move on' })).toBeVisible();
  await settled(page, card);
  await axe(page);
  await page.unroute('**/read?*');

  await context.clearPermissions();
  await send(page, '60126');
  await page.getByRole('button', { name: 'Switch' }).click();
  const next = page.getByTestId('unit-card');
  await expect(next.locator('.g-card__title')).toHaveText('Line 1');
  for (let i = 1; i <= 5; i++) {
    await expect(next.locator('.g-card__title')).toHaveText(`Line ${i}`);
    await next.getByRole('button', { name: 'Record', exact: true }).click();
    await expect(next.getByText('The microphone is blocked.')).toBeVisible();
    await next.getByRole('button', { name: 'Move on' }).click();
  }
  await expect(page.getByTestId('finish-card')).toContainText('Not checked');
  expect(await task.count()).toBeGreaterThan(0);
});

interface Dialog {
  questions: { q: string; model: string }[];
}
interface Ask {
  fields: { field: string; model: string; answer: string }[];
}

test('60145: Coach hỏi, học sinh trả lời; sai thì You said và gợi ý; Move on hiện câu mẫu vàng; nút nghe câu hỏi', async ({ page }) => {
  await page.addInitScript(() => {
    const voices = [{ lang: 'en-GB', localService: true, name: 'x', default: true, voiceURI: 'x' }];
    const spoken: string[] = [];
    Object.assign(window, { spoken });
    Object.defineProperty(window, 'speechSynthesis', {
      value: { getVoices: () => voices, addEventListener() {}, removeEventListener() {}, cancel() {}, speak: (u: { text: string }) => void spoken.push(u.text) },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class { constructor(readonly text: string) {} } });
  });
  const { questions } = bodyOf<Dialog>('60145');
  const bodies = sniff(page);
  const { task, card } = await open(page, '60145');
  await card.getByRole('button', { name: 'Type' }).click();
  // Ô gõ làm card cao thêm và khung chat cuộn theo. Bấm khi nút còn đang chạy thì Playwright thử lại bằng cách
  // tự cuộn nút về đáy khung, App coi đó là học sinh cuộn lên đọc nên thôi dính đáy.
  await settled(page, card);
  await card.getByRole('button', { name: 'Listen' }).click();
  expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual([questions[0]?.q]);
  const submit = async (text: string) => {
    await card.locator('.t-entry input').fill(text);
    await card.getByRole('button', { name: 'Submit' }).click();
  };
  await settled(page, card);
  await axe(page);
  await submit('Nam');
  await expect(card.getByText('Use a full sentence.')).toBeVisible();
  await expect(card.locator('.g-quote')).toContainText('Nam');
  await settled(page, card);
  await noOverflow(card);
  await axe(page);
  await submit(questions[0]?.model as string);
  await expect(card.locator('.g-card__title')).toHaveText('Your answer 2');
  await expect(task.locator('.t-talk .g-msg')).toHaveCount(2);
  await settled(page, card);
  for (const k of [1, 2, 3]) {
    await expect(card.getByRole('button', { name: 'Move on' })).toHaveCount(0);
    await submit('I do not know this');
    await expect(card.locator('.g-hint__count')).toHaveText(`${k}/3`);
  }
  await settled(page, card);
  await axe(page);
  const early = bodies.map((b) => b.text).join('\n');
  for (const q of questions.slice(1)) expect(early).not.toContain(q.model);
  await card.getByRole('button', { name: 'Move on' }).click();
  await expect(task.locator('.g-bubble--example')).toContainText(`Example answer${questions[1]?.model}`);
  for (const q of questions.slice(2)) {
    await expect(card).toContainText(q.q);
    await submit(q.model);
  }
  const finish = task.getByTestId('finish-card');
  await expect(finish).toContainText('2 of 4 on the first try');
  await card.locator('.g-strip .g-cell').nth(1).click();
  await expect(card.locator('.g-side--example')).toContainText(questions[1]?.model as string);
  await finish.getByRole('button', { name: 'See details' }).click();
  await noOverflow(finish);
  await axe(page);
});

test('60145 bằng Speak: You said, sai thì vùng thu trống lại, trả lời đạt thì sang câu sau', async ({ page }) => {
  const { questions } = bodyOf<Dialog>('60145');
  const { task, card } = await open(page, '60145');
  const say = async (text: string) => {
    await card.getByRole('button', { name: 'Record', exact: true }).click();
    await expect(card.getByText('1 sec · tap to stop')).toBeVisible();
    await card.getByRole('button', { name: 'Stop' }).click();
    await card.getByRole('textbox', { name: 'You said' }).fill(text);
    await settled(page, card);
    await card.getByRole('button', { name: "That's right" }).click();
  };
  await say('It is Minh I think');
  await expect(card.locator('.g-quote')).toContainText('It is Minh I think');
  await expect(card.getByText('Tap to record')).toBeVisible();
  await settled(page, card);
  await axe(page);
  for (const [i, q] of questions.entries()) {
    await expect(card.locator('.g-card__title')).toHaveText(`Your answer ${i + 1}`);
    await say(q.model);
  }
  await expect(task.getByTestId('finish-card')).toContainText('3 of 4 on the first try');
});

test('60146: hỏi đạt thì Coach trả lời, ghi vào sách, Next question; câu cuối bấm Finish', async ({ page }) => {
  const { fields } = bodyOf<Ask>('60146');
  const bodies = sniff(page);
  const { task, card } = await open(page, '60146');
  await card.getByRole('button', { name: 'Type' }).click();
  await expect(card).toContainText('Ask the AI about Name.');
  await settled(page, card);
  await axe(page);
  for (const [i, f] of fields.entries()) {
    await expect(card.locator('.g-card__title')).toHaveText(`Question ${i + 1}`);
    if (i === 1) {
      await card.locator('.t-entry input').fill('Class please');
      await card.getByRole('button', { name: 'Submit' }).click();
      await expect(card.locator('.g-hint__count')).toHaveText('1/3');
      await settled(page, card);
    }
    const early = bodies.map((b) => b.text).join('\n');
    for (const later of fields.slice(i)) expect(early).not.toContain(later.answer);
    await card.locator('.t-entry input').fill(f.model);
    await card.locator('.t-entry input').press('Enter');
    await expect(task.locator('.t-talk .g-msg')).toHaveCount((i + 1) * 2);
    await expect(task.locator('.t-talk .g-msg').last()).toContainText(f.answer);
    const btn = i === fields.length - 1 ? 'Finish' : 'Next question';
    await expect(card).toContainText(`Write it in your book, then tap ${btn}.`);
    await settled(page, card);
    if (i === 0) await axe(page);
    await card.getByRole('button', { name: btn }).click();
  }
  const finish = task.getByTestId('finish-card');
  await expect(finish).toContainText('3 of 4 on the first try');
  await finish.getByRole('button', { name: 'See details' }).click();
  await expect(finish).toContainText(`Coach: ${fields[0]?.answer}`);
  await axe(page);
});
