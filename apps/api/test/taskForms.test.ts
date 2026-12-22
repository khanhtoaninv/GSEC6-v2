// Trang Task Form (Spec 13.1c): nháp không đổi bản học sinh dùng, xuất bản mới đổi, lượt đang làm giữ phiên bản đã ghim.
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as schema from '../src/db/schema';
import { createHarness, docOf, type Harness } from './helpers/api';

let h: Harness;
let admin = '';
let an = '';
beforeAll(async () => {
  h = await createHarness();
  await h.user('admin', 'quantri', 'quan-tri-vien-2026');
  await h.user('student', 'an', 'hocsinh-an-1');
  admin = (await h.login('quantri', 'quan-tri-vien-2026')).cookie;
  an = (await h.login('an', 'hocsinh-an-1')).cookie;
});
afterAll(async () => h.dispose());

const FORM = '/api/admin/forms/choose.matrix';
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- thân JSON của API, test tự kiểm
const detail = async () => (await h.call('GET', FORM, { cookie: admin })).json as { version: number; rev: number; [k: string]: any };
const save = async (texts: Record<string, string>, params: Record<string, unknown> = {}, base?: { version: number; rev: number }) => {
  const d = base ?? (await detail());
  return h.call('POST', `${FORM}/draft`, { cookie: admin, body: { version: d.version, rev: d.rev, texts, params } });
};
const publish = async (base?: { version: number; rev: number }) => {
  const d = base ?? (await detail());
  return h.call('POST', `${FORM}/publish`, { cookie: admin, body: { version: d.version, rev: d.rev } });
};
const opened = async (code = '60113') => (await h.call('GET', `/api/tasks/${code}`, { cookie: an })).json;

describe('Task Form', () => {
  it('chỉ Admin; dạng không có thì 404', async () => {
    for (const [m, p] of [['GET', '/api/admin/forms'], ['GET', FORM], ['POST', `${FORM}/draft`], ['POST', `${FORM}/publish`], ['GET', '/api/admin/extras']] as const) {
      expect((await h.call(m, p, { cookie: an, ...(m === 'POST' ? { body: {} } : {}) })).status, p).toBe(403);
    }
    expect((await h.call('GET', '/api/admin/forms/nope', { cookie: admin })).status).toBe(404);
  });

  it('danh sách: 14 dạng, tổng 47 bài, chưa sửa mục nào', async () => {
    const { forms } = (await h.call('GET', '/api/admin/forms', { cookie: admin })).json;
    expect(forms).toHaveLength(14);
    expect(forms.reduce((n: number, f: { tasks: number }) => n + f.tasks, 0)).toBe(47);
    expect(forms.every((f: { edited: number; draft: boolean; liveVersion: number }) => f.edited === 0 && !f.draft && f.liveVersion === 1)).toBe(true);
  });

  it('lưu giống bản hiện tại thì không sinh bản mới', async () => {
    expect((await save({ 'common.submit': 'Submit' }, { stepMs: 650 })).status).toBe(200);
    expect(await detail()).toMatchObject({ version: 1, draft: false, texts: {}, params: {} });
  });

  it('nháp chưa tới học sinh; xuất bản thì lượt mới thấy, lượt đang làm giữ chữ và tham số cũ', async () => {
    const attempt = (await h.call('POST', '/api/attempts', { cookie: an, body: { code: '60113' } })).json.attemptId as string;
    expect((await save({ 'common.submit': 'Send it' }, { viFromTry: 1 })).status).toBe(200);
    expect(await detail()).toMatchObject({ version: 2, draft: true, liveVersion: 1, texts: { 'common.submit': 'Send it' }, params: { viFromTry: 1 } });
    expect((await opened()).texts['common.submit']).toBe('Submit');
    expect((await publish()).status).toBe(200);
    expect(await detail()).toMatchObject({ version: 2, draft: false, liveVersion: 2 });
    const now = await opened();
    expect(now.texts['common.submit']).toBe('Send it');
    expect(now.params.viFromTry).toBe(1);
    // Dạng khác không đổi theo.
    expect((await opened('60121')).texts['common.submit']).toBe('Submit');
    const pinned = await h.db.query.attempt.findFirst({ where: eq(schema.attempt.id, attempt) });
    const v = await h.db.query.taskFormVersion.findFirst({ where: eq(schema.taskFormVersion.id, pinned?.formVersionId as string) });
    expect(v?.version).toBe(1);
  });

  it('sửa trên bản cũ hoặc xuất bản khi không có nháp: 409, không ghi gì', async () => {
    const before = await detail();
    expect((await publish()).status).toBe(409);
    expect((await save({ 'common.submit': 'A' })).status).toBe(200);
    expect((await save({ 'common.submit': 'B' }, {}, before)).status).toBe(409);
    const draft = await detail();
    expect((await save({ 'common.submit': 'C' })).status).toBe(200);
    expect((await save({ 'common.submit': 'D' }, {}, draft)).status).toBe(409);
    expect((await publish(draft)).status).toBe(409);
    expect((await detail()).texts).toEqual({ 'common.submit': 'C' });
  });

  it('chữ hoặc tham số sai thì 400 kèm chỗ sai', async () => {
    const r = await save({ 'common.items': 'no var' }, { stepMs: 5 });
    expect(r.status).toBe(400);
    expect(r.json.issues.map((i: { path: string }) => i.path)).toEqual(['texts.common.items', 'params.stepMs']);
  });

  it('về mặc định rồi xuất bản: học sinh thấy lại chữ của App; có nhật ký', async () => {
    expect((await save({})).status).toBe(200);
    expect((await publish()).status).toBe(200);
    expect((await opened()).texts['common.submit']).toBe('Submit');
    const logs = await h.db.query.auditLog.findMany({ where: eq(schema.auditLog.targetId, 'choose.matrix') });
    expect(new Set(logs.map((l) => l.action))).toEqual(new Set(['form.save', 'form.publish']));
  });

  it('bài ghi đè riêng hiện ở Task Form và vẫn thắng Task Form', async () => {
    const task = (await h.db.query.task.findFirst({ where: eq(schema.task.code, '60114') }))?.id as string;
    const t = (await h.call('GET', `/api/admin/tasks/${task}`, { cookie: admin })).json;
    const doc = { ...docOf('60114'), overrides: { texts: { 'common.submit': 'Mine' }, params: { stepMs: 900 } } };
    expect((await h.call('POST', `/api/admin/tasks/${task}/draft`, { cookie: admin, body: { base: t.updatedAt, doc } })).status).toBe(200);
    expect((await h.call('POST', `/api/admin/tasks/${task}/publish`, { cookie: admin })).status).toBe(200);
    expect((await detail()).tasks.find((x: { code: string }) => x.code === '60114').overrides).toEqual(['texts.common.submit', 'params.stepMs']);
    expect((await opened('60114')).texts['common.submit']).toBe('Mine');
  });

  it('xem trước dùng chữ đang soạn, không cần lưu; chữ sai thì 400', async () => {
    const step = (texts: Record<string, string>) => h.call('POST', '/api/admin/preview', { cookie: admin, body: { doc: docOf('60113'), state: null, step: { do: 'open' }, layer: { texts, params: {} } } });
    expect((await step({ 'common.submit': 'Preview me' })).json.reply.texts['common.submit']).toBe('Preview me');
    expect((await step({ 'common.items': 'x' })).status).toBe(400);
  });

  it('nội dung phụ: 60146 có câu trả lời của Coach, 60154 có kho chi tiết, 60124 có mẹo âm', async () => {
    const { tasks } = (await h.call('GET', '/api/admin/extras', { cookie: admin })).json;
    const kinds = (code: string) => tasks.find((t: { code: string }) => t.code === code)?.extras.map((e: { kind: string }) => e.kind);
    expect(kinds('60146')).toContain('answers');
    expect(kinds('60154')).toEqual(['facts']);
    expect(kinds('60124')).toEqual(['sounds']);
    expect(kinds('60113')).toBeUndefined();
  });
});
