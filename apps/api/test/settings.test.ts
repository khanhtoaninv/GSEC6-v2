// Màn Cấu hình (Spec 13.1 mục 5): lưu từng mục, kiểm dữ liệu, chống ghi đè, có hiệu lực ngay.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { messageParams } from '../src/domain/notifications';
import { buildReport } from '../src/domain/reports';
import { parentTexts, saveSetting, serviceConfig } from '../src/domain/settings';
import { resolveParentTexts } from '@gsec/content/private';
import { createHarness, type Harness } from './helpers/api';
import { LESSON_1, finishDirect } from './helpers/work';

let h: Harness;
let admin = '';
let adminId = '';
let an = '';
let anId = '';
beforeAll(async () => {
  h = await createHarness();
  adminId = await h.user('admin', 'quantri', 'quan-tri-vien-2026');
  anId = await h.user('student', 'an', 'hocsinh-an-1', { fullName: 'Nguyễn An' });
  admin = (await h.login('quantri', 'quan-tri-vien-2026')).cookie;
  an = (await h.login('an', 'hocsinh-an-1')).cookie;
});
afterAll(async () => h.dispose());
beforeEach(async () => void (await h.db.delete(schema.settings)));

const view = async () => (await h.call('GET', '/api/admin/settings', { cookie: admin })).json;
const save = (key: string, value: Record<string, unknown>, base: number | null = null) => h.call('POST', '/api/admin/settings', { cookie: admin, body: { key, base, value } });

describe('cấu hình', () => {
  it('chỉ Admin xem và sửa được', async () => {
    expect((await h.call('GET', '/api/admin/settings', { cookie: an })).status).toBe(403);
    expect((await h.call('POST', '/api/admin/settings', { cookie: an, body: { key: 'limits', base: null, value: {} } })).status).toBe(403);
  });

  it('chưa lưu lần nào thì là mặc định', async () => {
    expect(await view()).toMatchObject({
      services: { value: { ai: 'simulated', stt: 'simulated', pronunciation: 'simulated', zalo: 'simulated' }, savedAt: null },
      limits: { value: { aiPerTask: 30, aiPerDay: 100, audioSecondsPerDay: 900 } },
      chat: { value: {}, savedAt: null },
      sources: ['simulated', 'off'],
    });
  });

  it('nguồn và hạn mức: lưu, có hiệu lực ngay, có nhật ký; giá trị lạ thì 400', async () => {
    expect((await save('services', { ai: 'off', stt: 'simulated', pronunciation: 'simulated', zalo: 'simulated' })).status).toBe(200);
    expect((await save('limits', { aiPerTask: 5, aiPerDay: 50, audioSecondsPerDay: 60 })).status).toBe(200);
    expect(await serviceConfig(h.db)).toMatchObject({ sources: { ai: 'off' }, limits: { aiPerTask: 5 } });
    const log = await h.db.query.auditLog.findFirst({ where: eq(schema.auditLog.targetId, 'services') });
    expect(log).toMatchObject({ action: 'settings.update', actorId: adminId, detail: { ai: 'off' } });
    const at = (await view()).services.savedAt as number;
    for (const [key, value] of [['services', { ai: 'azure' }], ['services', { tts: 'off' }], ['limits', { aiPerDay: -1 }]] as const) {
      expect((await save(key, value, key === 'services' ? at : null)).status).toBe(400);
    }
    expect((await save('khac', {})).status).toBe(400);
  });

  it('hai người cùng sửa: người lưu sau nhận 409, kể cả lần lưu đầu tiên và khi ghi cùng lúc', async () => {
    expect((await save('limits', { aiPerDay: 10 })).status).toBe(200);
    expect((await save('limits', { aiPerDay: 20 })).status).toBe(409);
    const at = (await view()).limits.savedAt as number;
    const both = await Promise.all([1, 2].map((n) => saveSetting(h.db, { key: 'limits', base: at, value: { aiPerDay: n } }, adminId, at)));
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    expect((await save('limits', { aiPerDay: 30 }, at)).status).toBe(409);
  });

  it('câu Coach: chỉ lưu câu khác mặc định, học sinh nhận khi mở App; thiếu biến thì 400', async () => {
    expect((await h.call('GET', '/api/me', { cookie: an })).json).not.toHaveProperty('chatTexts');
    expect((await save('chat', { 'chat.hello': 'Welcome {name}!', 'chat.enterCode': 'Enter code' })).status).toBe(200);
    expect((await h.call('GET', '/api/me', { cookie: an })).json.chatTexts).toEqual({ 'chat.hello': 'Welcome {name}!' });
    expect((await h.login('an', 'hocsinh-an-1')).json.chatTexts).toEqual({ 'chat.hello': 'Welcome {name}!' });
    const at = (await view()).chat.savedAt as number;
    expect((await save('chat', { 'chat.hello': 'Welcome!' }, at)).json.issues[0].path).toBe('texts.chat.hello');
    expect((await save('chat', { 'common.submit': 'x' }, at)).status).toBe(400);
  });

  it('dữ liệu chữ hỏng thì dùng mặc định, không chặn đăng nhập', async () => {
    await h.db.insert(schema.settings).values({ key: 'chat', value: [1, 2], updatedAt: 1 });
    expect((await h.call('GET', '/api/me', { cookie: an })).status).toBe(200);
  });

  it('chữ tin Zalo theo Cấu hình; mỗi ô tối đa 100 ký tự', async () => {
    for (const code of LESSON_1) await finishDirect(h, anId, code);
    const [lesson, unit] = await Promise.all([buildReport(h.db, anId, { grade: 6, unit: 1, lesson: 1 }), buildReport(h.db, anId, { grade: 6, unit: 1 })]);
    if (!lesson || !unit) throw new Error('thiếu báo cáo');
    expect(messageParams('An', lesson, unit).lesson).toBe('Lesson 1 (Unit 1, Tiếng Anh 6)');
    expect((await save('parent', { 'parent.progress': 'Unit {unit}: {done} trên {total}' })).status).toBe(200);
    expect(messageParams('An', lesson, unit, resolveParentTexts(await parentTexts(h.db))).progress).toMatch(/^Unit 1: \d trên 8$/);
    expect((await save('parent', { 'parent.none': 'x'.repeat(101) }, (await view()).parent.savedAt)).status).toBe(400);
  });
});
