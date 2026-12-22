// Chạy SQL vào D1 CỤC BỘ (môi trường dev) qua wrangler, gọi thẳng bằng Node (không qua shell).
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { getTableColumns, getTableName, type Table } from 'drizzle-orm';
import { ROOT } from './content';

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

/** Chạy wrangler (gọi bằng Node, không qua shell) trong apps/api. */
export function wrangler(args: string[], opts: { stdio?: 'inherit' | 'ignore' } = {}): void {
  const apiDir = join(ROOT, 'apps', 'api');
  const pkg = createRequire(join(apiDir, 'package.json')).resolve('wrangler/package.json');
  execFileSync(process.execPath, [join(dirname(pkg), 'bin', 'wrangler.js'), ...args], { cwd: apiDir, stdio: opts.stdio ?? 'inherit' });
}

/**
 * Ghi SQL ra `apps/api/.wrangler/<tên>.sql` rồi chạy vào D1 cục bộ; tệp bị xóa nội dung sau khi chạy.
 * `persistTo` (tương đối với apps/api) để dùng một D1 cục bộ riêng, ví dụ cho e2e.
 */
export function runLocalSql(sql: string, name: string, persistTo?: string): void {
  const apiDir = join(ROOT, 'apps', 'api');
  mkdirSync(join(apiDir, '.wrangler'), { recursive: true });
  const rel = `.wrangler/${name}.sql`;
  writeFileSync(join(apiDir, rel), sql, 'utf8');
  try {
    wrangler(['d1', 'execute', 'DB', '--local', '--env', 'dev', `--file=${rel}`, ...(persistTo ? [`--persist-to=${persistTo}`] : [])], {
      stdio: persistTo ? 'ignore' : 'inherit',
    });
  } finally {
    writeFileSync(join(apiDir, rel), '', 'utf8');
  }
}
