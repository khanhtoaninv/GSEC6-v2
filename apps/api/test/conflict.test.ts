// Khóa ghi theo `rev` (Kế hoạch v2 12.3 bước 3.2, F5): hai yêu cầu cùng lúc không ghi đè lẫn nhau.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ConflictError, finishAttempt, loadAttempt, saveState } from '../src/domain/learning';
import { createHarness, docOf, type Harness } from './helpers/api';

let h: Harness;
let cookie = '';
let userId = '';
beforeAll(async () => {
  h = await createHarness();
  userId = await h.user('student', 'an', 'hocsinh-an-1');
  cookie = (await h.login('an', 'hocsinh-an-1')).cookie;
});
afterAll(async () => h.dispose());

const start = async (code: string) => (await h.call('POST', '/api/attempts', { cookie, body: { code } })).json.attemptId as string;
const row = (id: string) => h.d1.prepare('SELECT status, rev, state FROM attempt WHERE id = ?').bind(id).first<{ status: string; rev: number; state: string | null }>();
const unitCount = async (id: string) => (await h.d1.prepare('SELECT count(*) AS n FROM attempt_unit WHERE attempt_id = ?').bind(id).first<{ n: number }>())?.n;
const load = async (id: string) => (await loadAttempt(h.db, id, userId))!.attempt;
const unit = { index: 0, answers: {}, tries: 1, label: 'first', hintsUsed: 0, inputMode: 'type' as const };

describe('khóa ghi theo rev', () => {
  it('lưu trạng thái: người đọc trước mà ghi sau thì bị từ chối, trạng thái không đổi', async () => {
    const id = await start('60133');
    const [a, b] = [await load(id), await load(id)];
    await saveState(h.db, a, { at: 0, log: [[{ text: 'A', mode: 'type' }], [], [], []] });
    await expect(saveState(h.db, b, { at: 0, log: [] })).rejects.toBeInstanceOf(ConflictError);
    const r = await row(id);
    expect(r?.rev).toBe(1);
    expect(r?.state).toContain('"A"');
  });

  it('kết thúc dựa trên bản đọc cũ thì hoàn tác cả batch: lượt còn mở, không có dòng attempt_unit', async () => {
    const id = await start('60133');
    const [a, b] = [await load(id), await load(id)];
    await saveState(h.db, a, a.state);
    await expect(finishAttempt(h.db, b, {}, [unit])).rejects.toBeInstanceOf(ConflictError);
    expect((await row(id))?.status).toBe('open');
    expect(await unitCount(id)).toBe(0);
    await finishAttempt(h.db, await load(id), {}, [unit]);
    expect((await row(id))?.status).toBe('finished');
    expect(await unitCount(id)).toBe(1);
  });

  it('lượt đã bỏ dở không bị một yêu cầu đang chấm mở lại', async () => {
    const id = await start('60133');
    const a = await load(id);
    await h.call('POST', `/api/attempts/${id}/abandon`, { cookie });
    await expect(saveState(h.db, a, a.state)).rejects.toBeInstanceOf(ConflictError);
    await expect(finishAttempt(h.db, a, {}, [unit])).rejects.toBeInstanceOf(ConflictError);
    expect((await row(id))?.status).toBe('abandoned');
  });

  it('gửi trùng cùng lúc qua API: mỗi lần được nhận tính đúng một lượt, lần còn lại 409', async () => {
    const id = await start('60133');
    const body = { item: 0, answer: 'I do usually my homework', mode: 'type' };
    const res = await Promise.all(Array.from({ length: 6 }, () => h.call('POST', `/api/attempts/${id}/unit`, { cookie, body })));
    const ok = res.filter((r) => r.status === 200).length;
    expect(res.filter((r) => r.status === 409)).toHaveLength(6 - ok);
    for (const r of res.filter((x) => x.status === 409)) expect(r.json.error).toBe('conflict');
    const r = await row(id);
    expect(ok).toBeGreaterThan(0);
    expect(r?.rev).toBe(ok);
    expect((JSON.parse(r?.state ?? '{}') as { log: unknown[][] }).log[0]).toHaveLength(ok);
  });

  it('nộp trùng câu trả lời kết thúc bài: chỉ một card kết thúc, một bộ dữ liệu thô', async () => {
    const keys = (docOf('60113').body as { items: { key: string }[] }).items.map((i) => i.key);
    const id = await start('60113');
    const res = await Promise.all([1, 2, 3].map(() => h.call('POST', `/api/attempts/${id}/first`, { cookie, body: { answers: keys } })));
    expect(res.filter((r) => r.status === 200)).toHaveLength(1);
    expect(res.every((r) => [200, 404, 409].includes(r.status))).toBe(true);
    expect(await unitCount(id)).toBe(keys.length);
  });
});
