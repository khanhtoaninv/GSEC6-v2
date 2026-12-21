import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/d1';
import { getPlatformProxy } from 'wrangler';
import * as schema from '../../src/db/schema';

const API_DIR = join(import.meta.dirname, '..', '..');
const MIGRATIONS = join(API_DIR, 'src', 'db', 'migrations');

/**
 * D1 thật chạy trong workerd (qua wrangler, đọc chính wrangler.toml, môi trường dev),
 * không lưu xuống đĩa, đã chạy mọi migration.
 */
export async function createTestDb() {
  const proxy = await getPlatformProxy<{ DB: D1Database }>({
    configPath: join(API_DIR, 'wrangler.toml'),
    environment: 'dev',
    persist: false,
  });
  const d1 = proxy.env.DB;
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort()) {
    const sql = readFileSync(join(MIGRATIONS, file), 'utf8');
    for (const stmt of sql.split('--> statement-breakpoint').map((s) => s.trim()).filter(Boolean)) {
      await d1.prepare(stmt).run();
    }
  }
  return { d1, db: drizzle(d1, { schema }), dispose: () => proxy.dispose() };
}
