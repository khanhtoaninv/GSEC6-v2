// Bộ ghi âm thật trên bản build có đúng CSP (Kế hoạch v2 12.3 bước 3.4): WAV gửi lên, nghe lại, từ chối quyền,
// dịch vụ lỗi, micro tắt hẳn. Tiếng do micro giả của Chrome phát.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { ROOT } from '../tools/lib/content';
import { E2E } from './accounts';
import { ALLOWED, STUDENT, axe, buttonHeights, gapToComposer, lastTask, login, send } from './helpers';

const CSP = /Content-Security-Policy: (.+)/.exec(readFileSync(join(ROOT, 'apps/student/public/_headers'), 'utf8'))?.[1] as string;

interface MicWindow extends Window {
  tracks: MediaStreamTrack[];
}
const liveTracks = (page: Page) => page.evaluate(() => (window as unknown as MicWindow).tracks.filter((t) => t.readyState === 'live').length);

/** `vite preview` không đọc `_headers`: gắn CSP thật vào trang, và ghi lại mọi track micro đã mở. */
async function open(page: Page, code = '60133') {
  await page.route(`${STUDENT}/**`, async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const res = await route.fetch();
    await route.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': CSP } });
  });
  await page.addInitScript(() => {
    const w = window as unknown as MicWindow;
    w.tracks = [];
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (c) => {
      const s = await real(c);
      w.tracks.push(...s.getTracks());
      return s;
    };
  });
  await login(page, E2E.student.username, E2E.student.password);
  await send(page, code);
  const card = lastTask(page).getByTestId('unit-card');
  await expect(card.getByText('Tap to record')).toBeVisible();
  return card;
}

const settled = async (page: Page, card: ReturnType<Page['locator']>) => {
  await expect.poll(async () => Math.abs((await gapToComposer(page, card)) - 26)).toBeLessThanOrEqual(1);
  for (const b of await buttonHeights(page)) expect(ALLOWED.has(b.h), `${b.h}px ${b.what}`).toBe(true);
};

test('thu, gửi WAV 16 kHz mono đúng thời lượng, nghe lại, micro tắt khi dừng; chỉ mở micro khi bấm', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
  });
  const card = await open(page);
  expect(await page.evaluate(() => (window as unknown as MicWindow).tracks.length)).toBe(0);
  const request = page.waitForRequest((r) => r.url().includes('/transcribe'));
  await card.getByRole('button', { name: 'Record' }).click();
  await expect(card.getByText('2 sec · tap to stop')).toBeVisible();
  expect(await liveTracks(page)).toBe(1);
  await card.getByRole('button', { name: 'Stop' }).click();
  const req = await request;
  expect(req.url()).toMatch(/\/transcribe\?item=0$/);
  const wav = req.postDataBuffer() as Buffer;
  expect(wav.toString('latin1', 0, 4) + wav.toString('latin1', 8, 12)).toBe('RIFFWAVE');
  expect([wav.readUInt16LE(22), wav.readUInt32LE(24), wav.readUInt16LE(34)]).toEqual([1, 16_000, 16]);
  const samples = (wav.length - 44) / 2;
  expect(samples / 16_000).toBeGreaterThan(1.5);
  expect(samples / 16_000).toBeLessThan(4);
  let peak = 0;
  for (let i = 44; i < wav.length; i += 2) peak = Math.max(peak, Math.abs(wav.readInt16LE(i)));
  expect(peak, 'bản thu phải có tiếng').toBeGreaterThan(300);
  expect((await req.response())?.status()).toBe(200);

  await expect(card.getByRole('textbox', { name: 'You said' })).toHaveValue('');
  expect(await liveTracks(page)).toBe(0);
  await settled(page, card);
  await axe(page);
  await card.getByRole('button', { name: 'Play my recording' }).click();
  await expect(card.getByRole('button', { name: 'Stop playing' })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Play my recording' })).toBeVisible();
  expect(violations).toEqual([]);
});

test('đang thu mà đổi cách nhập, đổi mã: micro tắt hẳn', async ({ page }) => {
  const card = await open(page);
  await card.getByRole('button', { name: 'Record' }).click();
  await expect(card.getByRole('button', { name: 'Stop' })).toBeVisible();
  await card.getByRole('button', { name: 'Type' }).click();
  await expect.poll(() => liveTracks(page)).toBe(0);
  await card.getByRole('button', { name: 'Speak' }).click();
  await card.getByRole('button', { name: 'Record' }).click();
  await expect(card.getByRole('button', { name: 'Stop' })).toBeVisible();
  expect(await liveTracks(page)).toBe(1);
  await send(page, '60174');
  await page.getByRole('button', { name: 'Switch' }).click();
  await expect(page.getByText('60133 · not finished')).toBeVisible();
  await expect.poll(() => liveTracks(page)).toBe(0);
});

test('micro bị chặn: báo rõ, không hỏi chấm, chuyển sang Type làm tiếp được', async ({ page, context }) => {
  await context.clearPermissions();
  const card = await open(page);
  await card.getByRole('button', { name: 'Record' }).click();
  await expect(card.getByText('The microphone is blocked.')).toBeVisible();
  await settled(page, card);
  await axe(page);
  await card.getByRole('button', { name: 'Type' }).click();
  await card.locator('.t-entry input').fill('I usually do my homework after dinner.');
  await card.getByRole('button', { name: 'Submit' }).click();
  await expect(card.locator('.g-card__title')).toHaveText('Sentence 2');
});

test('dịch vụ lỗi và hết hạn mức: báo rõ, không tính lượt, thu lại được', async ({ page }) => {
  const card = await open(page);
  const units: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('/unit')) units.push(r.url());
  });
  const take = async () => {
    await card.getByRole('button', { name: 'Record' }).click();
    await expect(card.getByText('1 sec · tap to stop')).toBeVisible();
    await card.getByRole('button', { name: 'Stop' }).click();
  };
  for (const [status, error, text] of [
    [503, 'service_down', 'Speech-to-text is not working right now.'],
    [429, 'rate_limited', 'You have used all your recording time for today.'],
  ] as const) {
    await page.route('**/transcribe?*', (r) => r.fulfill({ status, json: { error } }), { times: 1 });
    await take();
    await expect(card.getByText(text)).toBeVisible();
    await settled(page, card);
  }
  await take();
  await expect(card.getByRole('textbox', { name: 'You said' })).toBeVisible();
  expect(units).toHaveLength(0);
  await expect(card.locator('.g-hint__count')).toHaveCount(0);
});
