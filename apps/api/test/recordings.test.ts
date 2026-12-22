// Lưu và nghe ghi âm (Spec 15; T5; Q4 của GĐ4): chỉ khi có đồng ý, bản cuối của mỗi câu, đúng quyền, có nhật ký, xóa quá hạn.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as schema from '../src/db/schema';
import { runHourly } from '../src/domain/jobs';
import { KEEP_MS } from '../src/domain/recordings';
import { createHarness, docOf, type Harness } from './helpers/api';
import { wavOf } from './helpers/wav';
import { finishDirect } from './helpers/work';

let h: Harness;
let teacher = '';
let other = '';
let anh = '';
let anhId = '';
let classId = '';
beforeAll(async () => {
  h = await createHarness();
  await h.user('teacher', 'co-lan', 'giao-vien-lan-1');
  await h.user('teacher', 'thay-huy', 'giao-vien-huy-1');
  anhId = await h.user('student', 'anh', 'hocsinh-anh-1');
  teacher = (await h.login('co-lan', 'giao-vien-lan-1')).cookie;
  other = (await h.login('thay-huy', 'giao-vien-huy-1')).cookie;
  anh = (await h.login('anh', 'hocsinh-anh-1')).cookie;
  classId = (await h.call('POST', '/api/classes', { cookie: teacher, body: { name: '6A', grade: 6 } })).json.id;
  const code = (await h.call('GET', `/api/classes/${classId}`, { cookie: teacher })).json.joinCode;
  await h.call('POST', '/api/my/classes/join', { cookie: anh, body: { code } });
});
afterAll(async () => h.dispose());
beforeEach(async () => {
  h.resetLimiter();
  h.files.clear();
  await h.db.delete(schema.recording);
  await consent(true);
});

const consent = (on: boolean) => h.db.update(schema.studentProfile).set({ recordingConsent: on }).where(eq(schema.studentProfile.userId, anhId));
const start = async (code: string) => (await h.call('POST', '/api/attempts', { cookie: anh, body: { code } })).json.attemptId as string;
const speak = (id: string, item: number, ms: number) => h.call('POST', `/api/attempts/${id}/transcribe?item=${item}`, { raw: wavOf(ms), cookie: anh });
const rows = () => h.db.select().from(schema.recording);
const env = () => h.env();

/** Làm xong 60133: câu 1 nói (hai lần thu), các câu sau gõ. */
async function do60133() {
  const id = await start('60133');
  await speak(id, 0, 1000);
  await speak(id, 0, 2000);
  const items = (docOf('60133').body as { items: { accept: string[] }[] }).items;
  for (const [i, it] of items.entries()) {
    const r = await h.call('POST', `/api/attempts/${id}/unit`, { cookie: anh, body: { item: i, answer: it.accept[0], mode: i ? 'type' : 'speak' } });
    expect(r.json.ok).toBe(true);
  }
  return id;
}
const listen = (attemptId: string, n: number | string, cookie = teacher) => h.call('GET', `/api/classes/${classId}/students/${anhId}/attempts/${attemptId}/recordings/${n}`, { cookie });

describe('lưu bản ghi', () => {
  it('phụ huynh chưa đồng ý: không có dòng nào, không có tệp nào; bài vẫn làm bình thường', async () => {
    await consent(false);
    const id = await start('60133');
    expect((await speak(id, 0, 1000)).status).toBe(200);
    const read = await h.call('POST', `/api/attempts/${await start('60124')}/read?item=0`, { raw: wavOf(1000), cookie: anh });
    expect(read.status).toBe(200);
    expect(await rows()).toHaveLength(0);
    expect(h.files.size).toBe(0);
  });

  it('có đồng ý: giữ bản cuối của mỗi câu, hết hạn sau 1 năm; bài đọc theo mẫu cũng lưu', async () => {
    const id = await start('60133');
    await speak(id, 0, 1000);
    await speak(id, 0, 2000);
    const [r, ...more] = await rows();
    expect(more).toHaveLength(0);
    expect(r).toMatchObject({ attemptId: id, unitIndex: 0, durationMs: 2000, r2Key: `rec/${id}/0.wav` });
    expect((r?.expiresAt ?? 0) - (r?.createdAt ?? 0)).toBe(KEEP_MS);
    expect([...h.files]).toHaveLength(1);
    expect(h.files.get(`rec/${id}/0.wav`)?.byteLength).toBe(wavOf(2000).byteLength);
    const reading = await start('60124');
    await h.call('POST', `/api/attempts/${reading}/read?item=0`, { raw: wavOf(1000), cookie: anh });
    expect(h.files.has(`rec/${reading}/0.wav`)).toBe(true);
  });

  it('R2 lỗi: học sinh vẫn nhận kết quả', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const id = await start('60133');
    const broken = { ...h.media, put: async () => Promise.reject(new Error('r2')) } as unknown as R2Bucket;
    const r = await h.call('POST', `/api/attempts/${id}/transcribe?item=0`, { raw: wavOf(1000), cookie: anh, env: { MEDIA: broken } });
    expect(r.status).toBe(200);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('nghe bản ghi', () => {
  it('giáo viên của lớp nghe được, có nhật ký; số câu nào có bản ghi thì hiện ở chi tiết lượt', async () => {
    const id = await do60133();
    const detail = await h.call('GET', `/api/classes/${classId}/students/${anhId}/attempts/${id}`, { cookie: teacher });
    expect(detail.json.items.map((i: { recordingMs?: number }) => i.recordingMs ?? 0).filter(Boolean)).toEqual([2000]);
    const r = await listen(id, 1);
    expect(r.status).toBe(200);
    expect(r.headers.get('Content-Type')).toBe('audio/wav');
    expect(r.headers.get('Cache-Control')).toBe('no-store');
    const log = await h.db.select().from(schema.auditLog).where(eq(schema.auditLog.action, 'recording.listen'));
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ targetType: 'recording', detail: { studentId: anhId, attemptId: id, unit: 0 } });
    expect((await listen(id, 2)).status).toBe(404);
    for (const bad of [0, 'x', '1.5']) expect((await listen(id, bad)).status).toBe(400);
  });

  it('giáo viên khác 404, học sinh 403; rút đồng ý hoặc rời lớp thì không nghe được nữa', async () => {
    const id = await do60133();
    expect((await listen(id, 1, other)).status).toBe(404);
    expect((await listen(id, 1, anh)).status).toBe(403);
    await consent(false);
    expect((await listen(id, 1)).status).toBe(404);
    await consent(true);
    await h.d1.prepare('UPDATE enrollment SET left_at = 1').run();
    expect((await listen(id, 1)).status).toBe(404);
    await h.d1.prepare('UPDATE enrollment SET left_at = NULL').run();
    expect((await listen(id, 1)).status).toBe(200);
  });
});

describe('xóa theo giờ', () => {
  const put = async (attemptId: string, expiresAt: number) => {
    const r2Key = `rec/${attemptId}/0.wav`;
    await h.db.insert(schema.recording).values({ id: crypto.randomUUID(), attemptId, unitIndex: 0, r2Key, durationMs: 1000, createdAt: 1, expiresAt });
    h.files.set(r2Key, wavOf(300));
  };
  const later = Date.now() + KEEP_MS;

  it('xóa bản quá hạn và bản của lượt bỏ dở, giữ bản còn hạn; ghi nhật ký số bản', async () => {
    const keep = await finishDirect(h, anhId, '60133');
    await put(keep, later);
    await put(await finishDirect(h, anhId, '60133'), 5);
    await put(await finishDirect(h, anhId, '60133', { status: 'abandoned' }), later);
    expect((await runHourly(env())).purged).toBe(2);
    expect([...h.files.keys()]).toEqual([`rec/${keep}/0.wav`]);
    expect((await rows()).map((r) => r.attemptId)).toEqual([keep]);
    const log = await h.db.select().from(schema.auditLog).where(eq(schema.auditLog.action, 'recording.purge'));
    expect(log[0]).toMatchObject({ actorId: null, detail: { count: 2 } });
  });

  it('rút đồng ý thì mọi bản của em bị xóa; nhiều hơn một lô vẫn xóa hết', async () => {
    for (let i = 0; i < 95; i++) await put(await finishDirect(h, anhId, '60133', { labels: [] }), later);
    await consent(false);
    expect((await runHourly(env())).purged).toBe(95);
    expect(h.files.size).toBe(0);
    expect(await rows()).toHaveLength(0);
  });

  it('R2 lỗi: giữ dòng để lần sau xóa tiếp, lượt chạy báo hỏng nhưng việc gửi tin vẫn chạy', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await put(await finishDirect(h, anhId, '60133'), 5);
    const broken = { ...h.media, delete: async () => Promise.reject(new Error('r2')) } as unknown as R2Bucket;
    await expect(runHourly({ ...env(), MEDIA: broken })).rejects.toThrow('hourly_failed');
    expect(await rows()).toHaveLength(1);
    expect(spy).toHaveBeenCalledTimes(1);
    expect((await runHourly(env())).purged).toBe(1);
    spy.mockRestore();
  });
});
