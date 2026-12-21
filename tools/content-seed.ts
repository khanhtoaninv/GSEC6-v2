// Nạp tệp nội dung vào D1 CỤC BỘ (môi trường dev) — Kế hoạch v2 bước 0.7.
// Xóa dữ liệu nội dung và lượt làm cũ của D1 cục bộ rồi nạp lại. Không chạm staging/production.
// Dùng: pnpm db:migrate && pnpm seed   (thêm --sql-only để chỉ in SQL)
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { TaskDoc } from '@gsec/content/private';
import { getTableColumns, getTableName, type Table } from 'drizzle-orm';
import * as schema from '../apps/api/src/db/schema';
import { buildSeed } from '../apps/api/src/domain/seed';
import { ROOT, loadContent } from './lib/content';

function literal(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return v ? '1' : '0';
  if (typeof v === 'number') return String(v);
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return `'${s.replaceAll("'", "''")}'`;
}

/** Câu INSERT cho một bảng Drizzle (khóa JS → tên cột D1). */
export function toInsertSql(table: Table, rows: Record<string, unknown>[]): string[] {
  const cols = Object.entries(getTableColumns(table));
  return rows.map((row) => {
    const used = cols.filter(([key]) => row[key] !== undefined);
    const names = used.map(([, c]) => `"${c.name}"`).join(', ');
    const values = used.map(([key]) => literal(row[key])).join(', ');
    return `INSERT INTO "${getTableName(table)}" (${names}) VALUES (${values});`;
  });
}

const RESET = [
  'transcript',
  'recording',
  'attempt_unit',
  'attempt',
  'stored_content',
  'audio_asset',
  'task_version',
  'task',
  'task_form_version',
  'lesson_title',
  'unit',
];

function main(): void {
  const docs = loadContent().map((f) => TaskDoc.parse(f.data));
  const rows = buildSeed(docs, Date.now());
  for (const w of rows.warnings) console.warn(`• ${w}`);
  const sql = [
    ...RESET.map((t) => `DELETE FROM "${t}";`),
    ...toInsertSql(schema.unit, rows.units),
    ...toInsertSql(schema.task, rows.tasks),
    ...toInsertSql(schema.taskVersion, rows.versions),
    ...toInsertSql(schema.taskFormVersion, rows.formVersions),
  ].join('\n');
  if (process.argv.includes('--sql-only')) {
    console.warn(sql);
    return;
  }
  const dir = join(ROOT, 'apps', 'api', '.wrangler');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, 'seed.sql');
  writeFileSync(file, sql, 'utf8');
  // Gọi thẳng wrangler bằng Node (không qua shell); đường dẫn tệp tương đối với apps/api.
  const apiDir = join(ROOT, 'apps', 'api');
  const pkg = createRequire(join(apiDir, 'package.json')).resolve('wrangler/package.json');
  execFileSync(
    process.execPath,
    [join(dirname(pkg), 'bin', 'wrangler.js'), 'd1', 'execute', 'DB', '--local', '--env', 'dev', '--file=.wrangler/seed.sql'],
    { cwd: apiDir, stdio: 'inherit' },
  );
  const published = rows.tasks.filter((t) => t.status === 'published').length;
  console.warn(`Đã nạp ${rows.tasks.length} bài (${published} xuất bản, ${rows.tasks.length - published} nháp) vào D1 cục bộ.`);
}

if (process.argv[1]?.endsWith('content-seed.ts')) main();
