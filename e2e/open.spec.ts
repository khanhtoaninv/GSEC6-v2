// Bài mở do AI xét (Kế hoạch v2 12.3 bước 3.9–3.11) trên khổ 375×812: 12 mã chạy trọn, sửa, giữ, dữ liệu liên kết;
// đo mép card 26px, cỡ nút, axe; dò mạng để tiêu chí, từ khóa, lời sửa và điểm phát âm không lộ.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { loadContent } from '../tools/lib/content';
import { E2E } from './accounts';
import { ALLOWED, FORM_CODES, TALK_CODES, WRITE_CODES, axe, buttonHeights, gapToComposer, lastTask, login, send, sniff } from './helpers';

const bodyOf = <T>(code: string) => (loadContent().find((f) => (f.data as { code: string }).code === code)?.data as { body: T }).body;
const PRIVATE = /"(rules|phrases|keywords|correction|rubric|aiInstructions|schools|message|sim|sound|score|average)"\s*:/;

/** Câu trả lời đạt của từng mã; đề mở nên không có đáp án trong tệp nội dung. */
const WRITE: Record<string, string[]> = {
  '60115': ['My school is big.', 'In my school bag, I have a pen.', 'I also have a ruler.', 'I feel happy at school.'],
  '60135': ['Before school, I check my bag.', 'In class, I work with my friends.', 'At break time, I play chess.', 'After school, I play football.'],
  '60184': ['I go to school by bike.', "I have lunch at half past eleven.", "I finish school at four o'clock.", 'At break time, I play with my friends.', 'After school, I do my homework.'],
};
const PARAGRAPH = 'I study at Le Loi Secondary School. It is in Da Nang. It has a big library. Students can read books there. I like my school because the teachers are friendly.';
const FORM: Record<string, string[]> = {
  '60154': ['Green World School', 'It is an international school', 'I like English.', 'join the art club'],
  '60175': ['Rainbow School', 'near the sea', 'international', 'library, garden and pool', 'grow plants', 'help friends', 'It is fun.'],
};

async function settled(page: Page, card: Locator) {
  await expect.poll(async () => Math.abs((await gapToComposer(page, card)) - 26)).toBeLessThanOrEqual(1);
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), `${b.h}px ${b.what}`).toBe(true);
}
const noOverflow = async (card: Locator) => expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);

async function openTask(page: Page, code: string) {
  await send(page, code);
  const task = lastTask(page);
  await expect(task).toBeVisible();
  return { task, card: task.getByTestId('unit-card') };
}
async function submit(card: Locator, text: string) {
  await card.locator('.t-entry').getByRole('textbox').fill(text);
  await card.getByRole('button', { name: 'Submit' }).click();
}
async function say(card: Locator, text: string) {
  await card.getByRole('button', { name: 'Record', exact: true }).click();
  await expect(card.getByText('1 sec · tap to stop')).toBeVisible();
  await card.getByRole('button', { name: 'Stop' }).click();
  await card.getByRole('textbox', { name: 'You said' }).fill(text);
  await card.getByRole('button', { name: "That's right" }).click();
}
/** Nộp lần lượt từng câu; chờ card sang đúng câu rồi mới gõ, kẻo chữ mất khi ô được làm trống. */
async function submitEach(card: Locator, answers: string[]) {
  for (const [i, a] of answers.entries()) {
    await expect(card.locator('.g-card__title')).toHaveText(`Sentence ${i + 1}`);
    await submit(card, a);
  }
}
const assertPrivate = (bodies: { url: string; text: string }[]) => {
  for (const b of bodies) expect(b.text, b.url).not.toMatch(PRIVATE);
};

for (const code of WRITE_CODES) {
  test(`${code}: viết theo khung chạy trọn, có câu sửa và câu giữ`, async ({ page }) => {
    test.slow();
    const answers = WRITE[code] as string[];
    const { frames } = bodyOf<{ frames: { stem: string }[] }>(code);
    const bodies = sniff(page);
    await login(page, E2E.student.username, E2E.student.password);
    const { task, card } = await openTask(page, code);
    await expect(card).toContainText('AI is simulated');
    await card.getByRole('button', { name: 'Type' }).click();
    for (const [i, answer] of answers.entries()) {
      await expect(card.locator('.g-card__title')).toHaveText(`Sentence ${i + 1}`);
      await expect(card).toContainText(frames[i]?.stem as string);
      if (i === 0) await settled(page, card);
      if (i < 2) {
        await submit(card, 'Nothing');
        await expect(card.getByText('One thing to check.')).toBeVisible();
        await expect(card.locator('.g-quote')).toContainText('Nothing');
        await settled(page, card);
        await noOverflow(card);
        if (i === 0) await axe(page);
      }
      if (i === 1) await card.getByRole('button', { name: 'Keep my sentence' }).click();
      else await submit(card, answer);
    }
    const finish = task.getByTestId('finish-card');
    await expect(finish).toContainText(new RegExp(`${answers.length} sentences saved for ${Number(code) + 1}`));
    await finish.getByRole('button', { name: 'See details' }).click();
    for (const label of ['Improved ✓', 'Kept, with a note', 'Ready ✓']) await expect(finish).toContainText(label);
    await expect(finish).not.toContainText(/\/100|on the first try/);
    await axe(page);
    assertPrivate(bodies);
  });
}

test('60165: dải tiêu chí, đếm từ, sửa rồi đạt', async ({ page }) => {
  const bodies = sniff(page);
  await login(page, E2E.student.username, E2E.student.password);
  const { task, card } = await openTask(page, '60165');
  await card.getByRole('button', { name: 'Type' }).click();
  await expect(card.locator('.g-criteria li')).toHaveCount(3);
  await expect(card).toContainText('0 words (the book asks for 40–50)');
  await settled(page, card);
  await axe(page);
  await submit(card, 'I like my school.');
  await expect(card.locator('.g-criteria .g-cell--fixed')).toHaveCount(2);
  await settled(page, card);
  await noOverflow(card);
  await axe(page);
  await submit(card, PARAGRAPH);
  const finish = task.getByTestId('finish-card');
  await expect(finish).toContainText('Paragraph saved for 60166');
  await expect(card.locator('.g-criteria .g-cell--ok')).toHaveCount(3);
  await finish.getByRole('button', { name: 'See details' }).click();
  await expect(finish.locator('.t-tag')).toHaveText(['Improved ✓', 'Improved ✓', 'Ready ✓']);
  assertPrivate(bodies);
});

for (const code of FORM_CODES) {
  test(`${code}: biểu mẫu nộp một lần, nhắc dòng trống, sửa một dòng`, async ({ page }) => {
    test.slow();
    const answers = FORM[code] as string[];
    const { fields } = bodyOf<{ fields: { label: string; kind: string }[] }>(code);
    /** Dòng có quy tắc cố định: chọn sai để có bước sửa. */
    const wrong = code === '60154' ? { i: 1, text: 'It is in Lao Cai' } : { i: 3, text: 'library and garden' };
    const bodies = sniff(page);
    await login(page, E2E.student.username, E2E.student.password);
    await send(page, code);
    const task = lastTask(page);
    const work = task.getByTestId('work-card');
    await expect(work).toBeVisible();
    // Card cao hơn khung chat thì không neo đáy, hiện từ đỉnh (Spec 4.2): biểu mẫu 7 dòng của 60175.
    const frame = await page.locator('.composer').boundingBox();
    if (((await work.boundingBox())?.height ?? 0) < (frame?.y ?? 0) - 100) await settled(page, work);
    else await expect(work.locator('.g-card__title')).toBeInViewport();
    const height = async () => (await work.boundingBox())?.height;
    const before = await height();
    await work.getByRole('button', { name: 'Submit' }).click();
    await expect(work.getByText('Fill in every line first')).toBeVisible();
    expect(await height()).toBe(before);
    for (const [i, f] of fields.entries()) {
      const text = i === wrong.i ? wrong.text : (answers[i] as string);
      if (f.kind === 'choice') await work.getByRole('button', { name: text }).click();
      else await work.getByRole('textbox', { name: f.label }).fill(text);
    }
    await work.getByRole('button', { name: `Record: ${fields[wrong.i]?.label}` }).click();
    await expect(work.getByText('1 sec · tap to stop')).toBeVisible();
    await work.getByRole('button', { name: `Stop: ${fields[wrong.i]?.label}` }).click();
    await expect(work.getByText(/speech-to-text is simulated/)).toBeVisible();
    await noOverflow(work);
    await axe(page);
    await work.getByRole('button', { name: 'Submit' }).click();
    await expect(task.getByTestId('first-try-card')).toContainText('1 to check');
    const again = task.getByTestId('try-again-card');
    await settled(page, again);
    await axe(page);
    await again.getByRole('textbox').fill(answers[wrong.i] as string);
    await again.getByRole('button', { name: 'Submit' }).click();
    const finish = task.getByTestId('finish-card');
    await expect(finish).toContainText(`Saved for ${Number(code) + 1}`);
    await finish.getByRole('button', { name: 'See details' }).click();
    await expect(finish).toContainText('Improved ✓');
    await noOverflow(finish);
    assertPrivate(bodies);
  });
}

for (const code of TALK_CODES) {
  test(`${code}: Study with AI, hai câu hỏi, card nguồn, chỉ có nhãn`, async ({ page }) => {
    test.slow();
    const { prompt, followUp } = bodyOf<{ prompt: string; followUp: string }>(code);
    const bodies = sniff(page);
    await login(page, E2E.student.username, E2E.student.password);
    const { task, card } = await openTask(page, code);
    const source = task.getByTestId('source-card');
    await expect(source).toBeVisible();
    await noOverflow(source);
    await axe(page);
    await task.getByRole('button', { name: /Start speaking/ }).click();
    await expect(card).toContainText(prompt);
    await settled(page, card);
    await say(card, 'My school is big. I like it.');
    await expect(card.locator('.g-card__title')).toHaveText('Question 2');
    await expect(card).toContainText(followUp);
    await settled(page, card);
    await say(card, 'I like the library.');
    const finish = task.getByTestId('finish-card');
    await expect(finish).toContainText(`${code} complete`);
    await finish.getByRole('button', { name: 'See details' }).click();
    await expect(finish.locator('.t-tag')).toHaveCount(4);
    await expect(finish).not.toContainText(/\/100|on the first try/);
    await axe(page);
    assertPrivate(bodies);
  });
}

test('dữ liệu liên kết: 60115 → 60116 thấy câu vừa lưu; Reset 60115 thì về Demo notes', async ({ page }) => {
  test.slow();
  const own = 'My school is very old and quiet.';
  await login(page, E2E.student.username, E2E.student.password);
  const { task, card } = await openTask(page, '60115');
  await card.getByRole('button', { name: 'Type' }).click();
  await submitEach(card, [own, ...(WRITE['60115'] as string[]).slice(1)]);
  await expect(task.getByTestId('finish-card')).toBeVisible();
  await send(page, '60116');
  await expect(page.getByTestId('source-card')).toContainText('Saved by you');
  await expect(page.getByTestId('source-card')).toContainText(own);
  await send(page, '60115');
  await page.getByRole('button', { name: 'Switch' }).last().click();
  const again = lastTask(page);
  await again.getByRole('button', { name: 'Type' }).click();
  await submitEach(again.getByTestId('unit-card'), WRITE['60115'] as string[]);
  await again.getByTestId('finish-card').getByRole('button', { name: 'Reset' }).click();
  await expect(again.getByTestId('finish-card')).toHaveCount(0);
  await send(page, '60116');
  await page.getByRole('button', { name: 'Switch' }).last().click();
  await expect(page.getByTestId('source-card')).toContainText('Demo notes');
  await expect(page.getByText("You haven't done 60115 yet")).toBeVisible();
});

test('60116: AI tắt thì giữ bài chưa chấm; micro bị chặn thì gõ thay', async ({ page, context }) => {
  await login(page, E2E.student.username, E2E.student.password);
  await context.clearPermissions();
  const { task, card } = await openTask(page, '60116');
  await task.getByRole('button', { name: /Start speaking/ }).click();
  await card.getByRole('button', { name: 'Record', exact: true }).click();
  await expect(card.getByText('Or type what you said here.')).toBeVisible();
  await settled(page, card);
  await axe(page);
  await page.route('**/unit', (r) => r.fulfill({ status: 503, json: { error: 'service_down' } }), { times: 1 });
  await submit(card, 'My school is big.');
  await expect(card.getByText(/The AI checker is not working right now/)).toBeVisible();
  await card.getByRole('button', { name: 'Keep my talk' }).click();
  await expect(card.locator('.g-card__title')).toHaveText('Question 2');
});

test('60115 mạng chậm: gõ câu 2 trong lúc chờ câu 1 thì không mất chữ', async ({ page }) => {
  await login(page, E2E.student.username, E2E.student.password);
  const { card } = await openTask(page, '60115');
  await card.getByRole('button', { name: 'Type' }).click();
  await page.route('**/unit', async (r) => {
    await new Promise((ok) => setTimeout(ok, 1500));
    await r.continue();
  });
  await submit(card, 'My school is big.');
  const field = card.locator('.t-entry').getByRole('textbox');
  await field.press('ControlOrMeta+a');
  await field.pressSequentially('In my school bag');
  await expect(card.locator('.g-card__title')).toHaveText('Sentence 2');
  await expect(field).toHaveValue('In my school bag');
  await expect(field).toBeFocused();
});
