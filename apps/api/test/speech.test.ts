// Nhận âm thanh qua API (Kế hoạch v2 12.3 bước 3.3, 3.4): kiểm tệp, quyền, hạn mức, dịch vụ lỗi, nhật ký ẩn danh.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { aiQuota, takeQuota } from '../src/domain/services';
import { Limits, SETTING_LIMITS, SETTING_SERVICES, serviceConfig } from '../src/domain/settings';
import { createHarness, docOf, memoryLimiter, type Harness } from './helpers/api';
import { wavOf } from './helpers/wav';

let h: Harness;
let an = '';
let binh = '';
let anId = '';
beforeAll(async () => {
  h = await createHarness();
  anId = await h.user('student', 'an', 'hocsinh-an-1', { fullName: 'Nguyễn Văn An' });
  await h.user('student', 'binh', 'hocsinh-binh-1');
  await h.user('teacher', 'giaovien', 'giao-vien-2026-x');
  an = (await h.login('an', 'hocsinh-an-1')).cookie;
  binh = (await h.login('binh', 'hocsinh-binh-1')).cookie;
});
afterAll(async () => h.dispose());
beforeEach(async () => {
  h.resetLimiter();
  await h.db.delete(schema.settings);
  await h.db.delete(schema.aiLog);
});

const set = (key: string, value: unknown) => h.db.insert(schema.settings).values({ key, value, updatedAt: 1 });
const start = async (code: string) => (await h.call('POST', '/api/attempts', { cookie: an, body: { code } })).json.attemptId as string;
const send = (id: string, raw: Uint8Array | ReadableStream = wavOf(1000), item: string | number = 0, cookie = an) =>
  h.call('POST', `/api/attempts/${id}/transcribe?item=${item}`, { raw, cookie });
const state = (id: string) => h.d1.prepare('SELECT state, rev FROM attempt WHERE id = ?').bind(id).first();
const logs = () => h.db.select().from(schema.aiLog);

describe('POST /transcribe', () => {
  it('Giả lập: chữ trống, không tính lượt, nhật ký chỉ có mã ẩn danh và thời lượng', async () => {
    const id = await start('60133');
    const before = await state(id);
    const r = await send(id, wavOf(1500));
    expect(r.status).toBe(200);
    expect(r.json).toEqual({ text: '', simulated: true });
    expect(await state(id)).toEqual(before);
    const [row, ...rest] = await logs();
    expect(rest).toHaveLength(0);
    expect(row).toMatchObject({ role: 'stt', status: 'ok', model: 'simulated', output: { chars: 0, audioMs: 1500 } });
    expect(row?.anonId).toMatch(/^[0-9a-f]{24}$/);
    for (const secret of [id, anId, 'an', 'Nguyễn']) expect(Object.values(row ?? {})).not.toContain(secret);
  });

  it('tệp không phải WAV, quá cỡ dù khai nhỏ, sai đơn vị: 400, không gọi dịch vụ', async () => {
    const id = await start('60133');
    expect((await send(id, new TextEncoder().encode('<html></html>'))).status).toBe(400);
    expect((await send(id, new Uint8Array())).status).toBe(400);
    let sent = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(c) {
        sent += 100_000;
        if (sent > 20_000_000) c.close();
        else c.enqueue(new Uint8Array(100_000));
      },
    });
    expect((await send(id, endless)).status).toBe(400);
    expect(sent).toBeLessThan(3_000_000);
    for (const item of [1, -1, 'x', '', 60]) expect((await send(id, wavOf(1000), item)).status).toBe(400);
    expect(await logs()).toHaveLength(0);
  });

  it('quyền: chưa đăng nhập 401, giáo viên 403, học sinh khác 404; bài không nói hoặc khuôn Cả bài 404', async () => {
    const id = await start('60133');
    expect((await h.call('POST', `/api/attempts/${id}/transcribe?item=0`, { raw: wavOf(1000) })).status).toBe(401);
    const gv = (await h.login('giaovien', 'giao-vien-2026-x')).cookie;
    expect((await send(id, wavOf(1000), 0, gv)).status).toBe(403);
    expect((await send(id, wavOf(1000), 0, binh)).status).toBe(404);
    expect((await send(await start('60131'))).status).toBe(404);
  });

  it('dịch vụ tắt: 503, trạng thái nguyên vẹn, trả lại hạn mức, có dòng nhật ký lỗi', async () => {
    await set(SETTING_SERVICES, { stt: 'off' });
    await set(SETTING_LIMITS, { audioSecondsPerDay: 2 });
    const id = await start('60133');
    const before = await state(id);
    for (let i = 0; i < 3; i++) {
      const r = await send(id, wavOf(2000));
      expect([r.status, r.json.error]).toEqual([503, 'service_down']);
    }
    expect(await state(id)).toEqual(before);
    expect((await logs()).map((l) => l.status)).toEqual(['down', 'down', 'down']);
  });

  it('hết thời lượng ghi âm trong ngày: 429, vẫn gõ được; hạn mức tính riêng từng học sinh', async () => {
    await set(SETTING_LIMITS, { audioSecondsPerDay: 3 });
    const id = await start('60133');
    expect((await send(id, wavOf(1200))).status).toBe(200);
    expect((await send(id, wavOf(1200))).json.error).toBe('rate_limited');
    const accept = (docOf('60133').body as { items: { accept: string[] }[] }).items[0]?.accept[0];
    const typed = await h.call('POST', `/api/attempts/${id}/unit`, { cookie: an, body: { item: 0, answer: accept, mode: 'type' } });
    expect(typed.json.ok).toBe(true);
    const other = (await h.call('POST', '/api/attempts', { cookie: binh, body: { code: '60133' } })).json.attemptId as string;
    expect((await send(other, wavOf(1200), 0, binh)).status).toBe(200);
  });
});

describe('cấu hình dịch vụ', () => {
  it('chưa đặt thì mặc định; đặt một phần thì phần còn lại mặc định; giá trị hỏng thì báo lỗi', async () => {
    expect(await serviceConfig(h.db)).toEqual({
      sources: { ai: 'simulated', stt: 'simulated', pronunciation: 'simulated', zalo: 'simulated' },
      limits: { aiPerTask: 30, aiPerDay: 100, audioSecondsPerDay: 900 },
    });
    await set(SETTING_LIMITS, { aiPerDay: 5 });
    expect((await serviceConfig(h.db)).limits).toEqual({ aiPerTask: 30, aiPerDay: 5, audioSecondsPerDay: 900 });
    await set(SETTING_SERVICES, { ai: 'không có' });
    await expect(serviceConfig(h.db)).rejects.toThrow();
  });

  it('hạn mức AI: hết mức tổng thì phần đã trừ của mã được trả lại', async () => {
    const ns = memoryLimiter();
    const limits = Limits.parse({ aiPerTask: 3, aiPerDay: 2 });
    const use = (task: string) => takeQuota(ns, aiQuota(limits, 'u1', task), 'ai');
    await use('t1');
    const giveBack = await use('t2');
    for (let i = 0; i < 5; i++) await expect(use('t1')).rejects.toMatchObject({ name: 'QuotaError', what: 'ai' });
    await giveBack();
    await use('t1');
    await expect(use('t1')).rejects.toMatchObject({ what: 'ai' });
  });
});
