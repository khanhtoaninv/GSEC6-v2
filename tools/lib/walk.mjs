// Duyệt tệp mã của kho (bỏ thư mục sinh ra và thư viện).
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const ROOT = join(import.meta.dirname, '..', '..');
const SKIP = new Set(['node_modules', 'dist', 'coverage', '.wrangler', '.git']);

export function* walkFiles(dir, exts) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* walkFiles(p, exts);
    else if (exts.some((e) => name.endsWith(e))) yield relative(ROOT, p).replaceAll('\\', '/');
  }
}
