// Chạy API cho e2e (Kế hoạch v2 bước 1.10): D1 cục bộ RIÊNG ở apps/api/.wrangler/e2e, nạp lại mỗi lần,
// thêm tài khoản thử, rồi chạy wrangler dev ở cổng 8890. Không chạm D1 dev của người dùng.
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { TaskDoc } from '@gsec/content/private';
import * as schema from '../apps/api/src/db/schema';
import { buildSeed } from '../apps/api/src/domain/seed';
import { hashPassword } from '../apps/api/src/security/password';
import { ROOT, loadContent } from '../tools/lib/content';
import { runLocalSql, toInsertSql, wrangler } from '../tools/lib/localD1';
import { E2E, PORTS } from './accounts';

const PERSIST = '.wrangler/e2e';
const apiDir = join(ROOT, 'apps', 'api');

async function accounts(now: number): Promise<string[]> {
  const rows: { username: string; password: string; role: 'student' | 'teacher' | 'admin'; must: boolean; fullName?: string }[] = [
    { ...E2E.student, role: 'student', must: false },
    { ...E2E.fresh, role: 'student', must: true },
    { ...E2E.locked, role: 'student', must: false },
    { ...E2E.member, role: 'student', must: false },
    { ...E2E.teacher, role: 'teacher', must: false },
    { ...E2E.otherTeacher, role: 'teacher', must: false },
    { ...E2E.admin, role: 'admin', must: false },
  ];
  const sql: string[] = [];
  for (const r of rows) {
    const id = crypto.randomUUID();
    sql.push(
      ...toInsertSql(schema.user, [
        { id, role: r.role, username: r.username, displayName: r.role === 'teacher' ? (r.fullName ?? null) : null, passwordHash: await hashPassword(r.password), mustChangePassword: r.must, createdAt: now, updatedAt: now },
      ]),
    );
    if (r.role === 'student') sql.push(...toInsertSql(schema.studentProfile, [{ userId: id, fullName: r.fullName ?? r.username }]));
  }
  return sql;
}

async function main(): Promise<void> {
  rmSync(join(apiDir, PERSIST), { recursive: true, force: true });
  wrangler(['d1', 'migrations', 'apply', 'DB', '--local', '--env', 'dev', `--persist-to=${PERSIST}`], { stdio: 'ignore' });
  const now = Date.now();
  const rows = buildSeed(
    loadContent().map((f) => TaskDoc.parse(f.data)),
    now,
    'dev',
  );
  const sql = [
    ...toInsertSql(schema.unit, rows.units),
    ...toInsertSql(schema.task, rows.tasks),
    ...toInsertSql(schema.taskVersion, rows.versions),
    ...toInsertSql(schema.taskFormVersion, rows.formVersions),
    ...(await accounts(now)),
  ].join('\n');
  runLocalSql(sql, 'e2e-seed', PERSIST);
  const pkg = createRequire(join(apiDir, 'package.json')).resolve('wrangler/package.json');
  const child = spawn(
    process.execPath,
    [join(dirname(pkg), 'bin', 'wrangler.js'), 'dev', '--env', 'dev', '--port', String(PORTS.api), `--persist-to=${PERSIST}`],
    { cwd: apiDir, stdio: 'inherit' },
  );
  const stop = () => child.kill();
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  child.on('exit', (code) => process.exit(code ?? 0));
}

void main();
