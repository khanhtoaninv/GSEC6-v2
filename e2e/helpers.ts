// Thao tác dùng chung của e2e. Đáp án đọc từ tệp nội dung ở PHÍA TEST (App không bao giờ có).
import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, type Response } from '@playwright/test';
import { loadContent } from '../tools/lib/content';
import { PORTS } from './accounts';

export const STUDENT = `http://localhost:${PORTS.student}`;
export const CONSOLE = `http://localhost:${PORTS.console}`;

interface ChooseDoc {
  code: string;
  form: 'choose.matrix' | 'choose.bank' | 'choose.noKey';
  body: {
    labels?: string[];
    bank?: string[];
    display?: 'table' | 'box';
    items?: { key: string }[];
    fullLines?: string[];
    audio?: { segments: { script?: string }[] };
    options?: string[];
  };
}

export const CHOOSE: ChooseDoc[] = loadContent()
  .map((f) => f.data as unknown as ChooseDoc)
  .filter((d) => d.form.startsWith('choose.'))
  .sort((a, b) => a.code.localeCompare(b.code));

/** Mã thêm ở GĐ2, mỗi mã có bài e2e chạy trọn riêng (batch.spec, sequence.spec). */
export const ORDER_CODES = ['60144', '60164'];
export const BLANKS_CODES = ['60131'];
export const SEQUENCE_CODES = ['60133', '60134', '60163', '60174'];
/** Mã thêm ở GĐ3 (speaking.spec). */
export const REPEAT_CODES = ['60124', '60125', '60126'];
export const SOFT_CODES = ['60145', '60146'];
export const WRITE_CODES = ['60115', '60135', '60184'];
export const PARA_CODES = ['60165'];
export const FORM_CODES = ['60154', '60175'];
export const TALK_CODES = ['60116', '60136', '60155', '60166', '60176', '60185'];

/** Chuỗi riêng không được xuất hiện trong phản hồi API trước card kết thúc. */
export function secretsOf(d: ChooseDoc): string[] {
  const s = [...(d.body.fullLines ?? []), ...(d.body.audio?.segments.map((x) => x.script ?? '') ?? [])];
  return s.filter((x) => x.length >= 12);
}

/** `resume`: để Coach hỏi làm tiếp bài dở. Mặc định tắt vì các ca dùng chung tài khoản, ca trước hay để lại bài dở. */
export async function login(page: Page, username: string, password: string, url = `${STUDENT}/?audio=fast`, resume = false) {
  const student = url.startsWith(STUDENT);
  if (student && !resume) await page.route('**/api/attempts/current', (r) => r.fulfill({ json: { attempt: null } }));
  await page.goto(url);
  await page.getByLabel(student ? 'Username or email' : 'Tên đăng nhập hoặc email').fill(username);
  await page.getByLabel(student ? 'Password' : 'Mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: student ? 'Sign in' : 'Đăng nhập' }).click();
}

/** Câu trả lời lần đầu: đúng hết trừ hai câu đổi chỗ cho nhau (luôn hợp lệ với ngân hàng), để có bước sửa. */
export function firstAnswers(d: ChooseDoc): { answers: string[]; wrong: number[] } {
  const keys = (d.body.items ?? []).map((i) => i.key);
  const answers = [...keys];
  const j = keys.findIndex((k) => k !== keys[0]);
  if (j > 0) {
    answers[0] = keys[j] as string;
    answers[j] = keys[0] as string;
    return { answers, wrong: [0, j] };
  }
  answers[0] = wrongFor(d, 0, keys.slice(1));
  return { answers, wrong: answers[0] === keys[0] ? [] : [0] };
}

export async function send(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Ask your Coach…' }).fill(text);
  await page.getByRole('button', { name: 'Send' }).click();
}

export const lastTask = (page: Page) => page.locator('.chat__task').last();

/** Bài nghe: bấm Play và đợi nghe hết lượt 1 (audio giả lập chạy nhanh với ?audio=fast). */
export async function listenThrough(task: Locator) {
  const listen = task.getByTestId('listen-card');
  if ((await listen.count()) === 0) return;
  await listen.getByRole('button', { name: 'Play' }).click();
  await expect(task.getByTestId('work-card')).toBeVisible({ timeout: 20_000 });
}

/** Chọn một đáp án cho câu i ở card làm bài (bảng hoặc hộp). */
export async function pick(card: Locator, d: ChooseDoc, i: number, value: string) {
  const table = (d.body.display ?? (d.form === 'choose.matrix' ? 'table' : 'box')) === 'table';
  if (table) {
    await card.getByRole('button', { name: `${i + 1} ${value}`, exact: true }).click();
    return;
  }
  await card.locator('.g-strip .g-cell').nth(i).click();
  await card.locator('.g-option').filter({ has: card.page().locator('.g-option__label', { hasText: new RegExp(`^${escape(value)}$`) }) }).click();
}

/** Bước sửa: chạm là nộp. */
export async function repair(card: Locator, d: ChooseDoc, item: number, value: string) {
  const table = (d.body.display ?? (d.form === 'choose.matrix' ? 'table' : 'box')) === 'table';
  if (table) await card.getByRole('button', { name: `${item + 1} ${value}`, exact: true }).click();
  else await card.locator('.g-option').filter({ has: card.page().locator('.g-option__label', { hasText: new RegExp(`^${escape(value)}$`) }) }).click();
}

export function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Một lựa chọn khác đáp án mà vẫn hợp lệ (ngân hàng: chưa dùng hết số lần). */
export function wrongFor(d: ChooseDoc, i: number, used: string[]): string {
  const choices = d.body.labels ?? d.body.bank ?? [];
  const reuse = d.form === 'choose.bank' ? Number((d.body as { reuse?: number }).reuse ?? 1) : Infinity;
  const key = d.body.items?.[i]?.key;
  return choices.find((c) => c !== key && used.filter((u) => u === c).length < reuse) ?? (key as string);
}

/** Khoảng từ mép dưới phần tử tới mép trên ô nhập (Spec 4.2: 26px). */
export async function gapToComposer(page: Page, el: Locator): Promise<number> {
  const box = await el.boundingBox();
  const comp = await page.locator('.composer').boundingBox();
  if (!box || !comp) throw new Error('không đo được');
  return comp.y - (box.y + box.height);
}

/** Mọi nút đang hiện phải đúng một bậc: 44 chính, 32 phụ, 34 chip chat, 30 chip Lesson, 64 ghi âm. */
export async function buttonHeights(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('button, [role=button], input:not([type=hidden]):not([type=range])')]
      .filter((b) => {
        const r = b.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !b.closest('.g-word, .g-mark') && !b.classList.contains('g-word') && !b.classList.contains('g-mark');
      })
      .map((b) => ({ h: Math.round(b.getBoundingClientRect().height), what: `${b.tagName}.${b.className} "${(b.textContent ?? '').trim().slice(0, 20)}"` })),
  );
}

export const ALLOWED = new Set([44, 32, 34, 30, 64]);

export async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary ?? ""}`).join(" | ")}`)).toEqual([]);
}

/** Gom thân JSON của mọi phản hồi /api/ để dò đáp án. */
export function sniff(page: Page) {
  const bodies: { url: string; text: string }[] = [];
  const onResponse = async (r: Response) => {
    if (!r.url().includes('/api/')) return;
    try {
      bodies.push({ url: r.url(), text: await r.text() });
    } catch {
      /* phản hồi không có thân */
    }
  };
  page.on('response', (r) => void onResponse(r));
  return bodies;
}

/** Đo sau khi hiệu ứng xong: chữ "Congratulations!" nảy to thêm trong chớp mắt, đo đúng lúc đó sẽ thấy thừa vài px. */
export const noOverflow = async (card: Locator) => {
  await card.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined))));
  expect(await card.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
};

/** Bấm một nút trong hộp hỏi của console; `code`: gõ lại mã trước khi bấm. */
export async function answer(page: Page, name: string, code?: string) {
  const box = page.getByRole('dialog');
  if (code !== undefined) await box.getByLabel(/^Gõ lại/).fill(code);
  await box.getByRole('button', { name, exact: true }).click();
  await expect(box).toHaveCount(0);
}

/** Chọn một mục trong menu "⋯" của một dòng ở console. */
export async function rowMenu(page: Page, who: string, item: string) {
  await page.getByRole('button', { name: `Thao tác khác với ${who}`, exact: true }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
}
