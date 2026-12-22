// Tin Zalo cho phụ huynh (Spec 10.5): đúng một tin cho một Lesson, chỉ khi có đồng ý và số, thử lại, hủy, không lộ dữ liệu.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { simulated, ServiceError } from '@gsec/adapters';
import * as schema from '../src/db/schema';
import { runHourly } from '../src/domain/jobs';
import { MAX_ATTEMPTS, retryDelay } from '../src/domain/notifications';
import { SETTING_SERVICES } from '../src/domain/settings';
import { encryptField } from '../src/security/fieldCrypto';
import { createHarness, type Harness } from './helpers/api';
import { LESSON_1, do60113, finishDirect } from './helpers/work';

const KEY = btoa(String.fromCharCode(...new Uint8Array(32).fill(7)));
const PHONE = '0912345678';
const HOUR = 3_600_000;

let h: Harness;
let anh = '';
let anhId = '';
beforeAll(async () => {
  h = await createHarness();
  anhId = await h.user('student', 'anh', 'hocsinh-anh-1', { fullName: 'Trần Anh' });
  anh = (await h.login('anh', 'hocsinh-anh-1')).cookie;
});
afterAll(async () => h.dispose());
beforeEach(async () => {
  for (const t of [schema.notification, schema.attempt, schema.settings]) await h.db.delete(t);
  await profile({ zaloConsent: true, parentPhone: await encryptField(PHONE, KEY) });
  vi.restoreAllMocks();
});

const profile = (set: Partial<typeof schema.studentProfile.$inferInsert>) => h.db.update(schema.studentProfile).set(set).where(eq(schema.studentProfile.userId, anhId));
const rows = () => h.db.select().from(schema.notification);
const run = (now = Date.now()) => runHourly(h.env({ DATA_KEY: KEY }), now);
async function finishLesson() {
  for (const code of LESSON_1) await finishDirect(h, anhId, code);
  return do60113(h, anh);
}

describe('xếp hàng', () => {
  it('xong Lesson thì có đúng một tin; làm lại Lesson cũng không thêm tin', async () => {
    await finishLesson();
    expect(await rows()).toHaveLength(1);
    await h.db.delete(schema.attempt);
    await finishLesson();
    const [n, ...more] = await rows();
    expect(more).toHaveLength(0);
    expect(n).toMatchObject({ status: 'queued', kind: 'lessonDone', attempts: 0, payload: { grade: 6, unit: 1, lesson: 1 } });
  });

  it('không đồng ý hoặc không có số thì không xếp tin; học sinh vẫn được mừng', async () => {
    await profile({ zaloConsent: false });
    expect(await finishLesson()).toHaveProperty('lessonDone');
    await h.db.delete(schema.attempt);
    await profile({ zaloConsent: true, parentPhone: null });
    await finishLesson();
    expect(await rows()).toHaveLength(0);
  });
});

describe('gửi tin', () => {
  it('Giả lập: đánh dấu đã gửi một lần; adapter nhận tên, số và chữ, không có điểm; nhật ký không có tên hay số', async () => {
    const send = vi.spyOn(simulated.zalo, 'send');
    await finishLesson();
    expect((await run()).zalo).toEqual({ sent: 1, failed: 0, cancelled: 0 });
    expect((await run()).zalo).toEqual({ sent: 0, failed: 0, cancelled: 0 });
    expect(send).toHaveBeenCalledTimes(1);
    const msg = send.mock.calls[0]?.[0];
    const [n] = await rows();
    expect(msg).toMatchObject({ trackingId: n?.id, phone: PHONE, params: { student: 'Trần Anh', lesson: 'Lesson 1 (Unit 1, Tiếng Anh 6)', progress: 'Đã xong 1/8 Lesson của Unit 1' } });
    expect(msg?.params.highlight).toMatch(/^Làm tốt: /);
    expect(JSON.stringify(msg?.params)).not.toMatch(/điểm|%/);
    expect(n).toMatchObject({ status: 'sent', source: 'simulated', error: null });
    expect(n?.sentAt).toBeGreaterThan(0);
    for (const secret of ['Trần Anh', PHONE]) expect(JSON.stringify(n)).not.toContain(secret);
  });

  it('rút đồng ý, xóa số hoặc khóa tài khoản sau khi xếp hàng: hủy tin, không gửi', async () => {
    const send = vi.spyOn(simulated.zalo, 'send');
    await finishLesson();
    for (const change of [{ zaloConsent: false }, { zaloConsent: true, parentPhone: null }]) {
      await h.db.update(schema.notification).set({ status: 'queued', nextAt: 0 });
      await profile(change);
      expect((await run()).zalo?.cancelled).toBe(1);
    }
    await profile({ parentPhone: await encryptField(PHONE, KEY) });
    await h.db.update(schema.notification).set({ status: 'queued', nextAt: 0 });
    await h.db.update(schema.user).set({ status: 'disabled' }).where(eq(schema.user.id, anhId));
    expect((await run()).zalo?.cancelled).toBe(1);
    await h.db.update(schema.user).set({ status: 'active' }).where(eq(schema.user.id, anhId));
    expect(send).not.toHaveBeenCalled();
  });

  it('lỗi thì lùi dần rồi gửi lại; đủ 5 lần thì dừng, còn dấu lỗi', async () => {
    const send = vi.spyOn(simulated.zalo, 'send').mockRejectedValue(new ServiceError('timeout', 'zalo'));
    await finishLesson();
    let now = Date.now();
    expect(retryDelay(1)).toBeLessThan(HOUR);
    for (let i = 1; i <= MAX_ATTEMPTS; i++) {
      await run(now);
      expect((await rows())[0]).toMatchObject({ attempts: i, error: 'timeout', status: i < MAX_ATTEMPTS ? 'queued' : 'failed' });
      // Chưa tới giờ thì không gửi.
      await run(now + 60_000);
      expect(send).toHaveBeenCalledTimes(i);
      now += retryDelay(i);
    }
  });

  it('tắt Zalo: hàng đợi giữ nguyên, không tính là một lần gửi', async () => {
    await finishLesson();
    await h.db.insert(schema.settings).values({ key: SETTING_SERVICES, value: { zalo: 'off' }, updatedAt: 1 });
    expect((await run()).zalo).toEqual({ sent: 0, failed: 0, cancelled: 0 });
    expect((await rows())[0]).toMatchObject({ status: 'queued', attempts: 0 });
  });

  it('thiếu DATA_KEY ngoài dev: lượt chạy hỏng, tin còn nguyên', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await finishLesson();
    await expect(runHourly(h.env({ ENVIRONMENT: 'production' }))).rejects.toThrow('hourly_failed');
    expect((await rows())[0]).toMatchObject({ status: 'queued', attempts: 0 });
  });
});
