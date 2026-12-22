// Nạp tệp nội dung vào D1 CỤC BỘ (môi trường dev) — Kế hoạch v2 bước 0.7.
// Xóa dữ liệu nội dung và lượt làm cũ của D1 cục bộ rồi nạp lại. Không chạm staging/production.
// Dùng: pnpm db:migrate && pnpm seed   (thêm --sql-only để chỉ in SQL)
import { TaskDoc } from '@gsec/content/private';
import * as schema from '../apps/api/src/db/schema';
import { buildSeed } from '../apps/api/src/domain/seed';
import { loadContent } from './lib/content';
import { runLocalSql, toInsertSql } from './lib/localD1';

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
  const rows = buildSeed(docs, Date.now(), 'dev');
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
  runLocalSql(sql, 'seed');
  const published = rows.tasks.filter((t) => t.status === 'published').length;
  console.warn(`Đã nạp ${rows.tasks.length} bài (${published} xuất bản, ${rows.tasks.length - published} nháp) vào D1 cục bộ.`);
}

if (process.argv[1]?.endsWith('content-seed.ts')) main();
