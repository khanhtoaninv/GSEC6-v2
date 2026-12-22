import { TaskDoc } from '@gsec/content/private';
import { eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadContent } from '../../../tools/lib/content';
import * as schema from '../src/db/schema';
import type { StoredContent } from '../src/domain/links';
import { buildSeed } from '../src/domain/seed';
import { changeTaskCode, loadTaskDoc } from '../src/domain/tasks';
import { createTestDb } from './helpers/d1';

type TestDb = Awaited<ReturnType<typeof createTestDb>>;
let t: TestDb;

const docs = loadContent().map((f) => TaskDoc.parse(f.data));
const NOW = 1_766_000_000_000;

async function seed(db: TestDb['db']) {
  const rows = buildSeed(docs, NOW);
  await db.insert(schema.unit).values(rows.units);
  for (const r of rows.tasks) await db.insert(schema.task).values(r);
  for (const r of rows.versions) await db.insert(schema.taskVersion).values(r);
  for (const r of rows.formVersions) await db.insert(schema.taskFormVersion).values(r);
  return rows;
}

const idOf = async (code: string) =>
  (await t.db.query.task.findFirst({ where: eq(schema.task.code, code) }))?.id as string;

beforeAll(async () => {
  t = await createTestDb();
  await seed(t.db);
});
afterAll(async () => t.dispose());

describe('migration', () => {
  it('tạo đủ 23 bảng theo Kế hoạch v2 mục 5 và Spec 14.2', async () => {
    const r = await t.d1
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name")
      .all<{ name: string }>();
    expect(r.results.map((x) => x.name)).toEqual([
      'ai_log',
      'attempt',
      'attempt_unit',
      'audio_asset',
      'audit_log',
      'class',
      'enrollment',
      'invite',
      'lesson_title',
      'notification',
      'problem_report',
      'recording',
      'report',
      'session',
      'settings',
      'stored_content',
      'student_profile',
      'task',
      'task_form_version',
      'task_version',
      'transcript',
      'unit',
      'user',
    ]);
  });
});

describe('nạp nội dung đợt 1', () => {
  it('nạp đủ bài, một Unit và 14 phiên bản Task Form', async () => {
    expect(await t.db.$count(schema.task)).toBe(docs.length);
    expect(await t.db.$count(schema.unit)).toBe(1);
    expect(await t.db.$count(schema.taskFormVersion)).toBe(14);
    const u = await t.db.query.unit.findFirst();
    expect(u).toMatchObject({ grade: 6, unitNo: 1, name: 'My New School' });
  });

  it('bài còn việc chặn xuất bản thì là nháp', async () => {
    const draft = await t.db.query.task.findFirst({ where: eq(schema.task.code, '60115') });
    const pub = await t.db.query.task.findFirst({ where: eq(schema.task.code, '60113') });
    expect(draft?.status).toBe('draft');
    expect(pub?.status).toBe('published');
  });

  it('nội dung lưu không có mã 5 số; liên kết trỏ task.id', async () => {
    const id116 = await idOf('60116');
    const v = await t.db.query.taskVersion.findFirst({ where: eq(schema.taskVersion.taskId, id116) });
    const content = v?.content as StoredContent;
    expect(content).not.toHaveProperty('code');
    expect(content.link).toEqual({ from: await idOf('60115') });
  });

  it('báo liên kết tới mã chưa có (60155, 60166) và bỏ khỏi nội dung nạp', () => {
    const rows = buildSeed(docs.filter((d) => !['60155', '60166'].includes(d.code)), NOW);
    expect(rows.warnings).toEqual([
      '60154: liên kết tới 60155 chưa có, bỏ khỏi nội dung nạp.',
      '60165: liên kết tới 60166 chưa có, bỏ khỏi nội dung nạp.',
    ]);
  });

  it('chữ Task Form phiên bản 1 là chữ mặc định', async () => {
    const f = await t.db.query.taskFormVersion.findFirst({
      where: eq(schema.taskFormVersion.formId, 'choose.matrix'),
    });
    expect((f?.texts as Record<string, string>)['common.submit']).toBe('Submit');
    expect(f?.params).toEqual({ stepMs: 650, nudgeMs: 2600, viFromTry: 2, display: 'table' });
  });
});

describe('đổi Task ID (ADR 0005)', () => {
  it('đổi mã 60115 không làm gãy liên kết của 60116', async () => {
    const id115 = await idOf('60115');
    const id116 = await idOf('60116');
    expect(await changeTaskCode(t.db, id115, '60117', 'admin-1', NOW)).toEqual({ ok: true });
    const doc = await loadTaskDoc(t.db, id116);
    expect(doc?.link).toEqual({ from: '60117' });
    const moved = await t.db.query.task.findFirst({ where: eq(schema.task.id, id115) });
    expect(moved).toMatchObject({ code: '60117', lesson: 1, taskNo: 7 });
  });

  it('ghi audit_log mã cũ → mã mới', async () => {
    const a = await t.db.query.auditLog.findFirst({ where: eq(schema.auditLog.action, 'task.changeCode') });
    expect(a).toMatchObject({ actorId: 'admin-1', targetType: 'task', detail: { from: '60115', to: '60117' } });
  });

  it('đổi sang Unit mới thì tự có Unit', async () => {
    expect(await changeTaskCode(t.db, await idOf('60117'), '72315', null, NOW)).toEqual({ ok: true });
    const u = await t.db.query.unit.findFirst({ where: eq(schema.unit.grade, 7) });
    expect(u).toMatchObject({ unitNo: 23, name: null });
    expect((await loadTaskDoc(t.db, await idOf('60116')))?.link).toEqual({ from: '72315' });
  });

  it('từ chối mã sai, mã trùng, Task không có; đổi sang chính mã hiện tại thì không làm gì', async () => {
    const id = await idOf('60113');
    expect(await changeTaskCode(t.db, id, '5011x', null)).toEqual({ ok: false, error: 'invalid' });
    expect(await changeTaskCode(t.db, id, '60121', null)).toEqual({ ok: false, error: 'duplicate' });
    expect(await changeTaskCode(t.db, 'nope', '60199', null)).toEqual({ ok: false, error: 'not_found' });
    expect(await changeTaskCode(t.db, id, '60113', null)).toEqual({ ok: true });
  });

  it('đọc Task không có thì trả null', async () => {
    expect(await loadTaskDoc(t.db, 'nope')).toBeNull();
  });
});
