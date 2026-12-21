// Chặn tệp mã dài hơn 450 dòng (Kế hoạch v2 mục 6), trừ dữ liệu nạp và tệp sinh tự động.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, walkFiles } from './lib/walk.mjs';

export const MAX_LINES = 450;
const EXEMPT = [/^apps\/api\/src\/db\/migrations\//];

export function oversized(files, read = (f) => readFileSync(join(ROOT, f), 'utf8')) {
  return files
    .filter((f) => !EXEMPT.some((re) => re.test(f)))
    .map((f) => ({ f, n: read(f).split('\n').length - (read(f).endsWith('\n') ? 1 : 0) }))
    .filter(({ n }) => n > MAX_LINES);
}

if (import.meta.main) {
  const files = ['apps', 'packages', 'tools'].flatMap((d) => [
    ...walkFiles(join(ROOT, d), ['.ts', '.tsx', '.js', '.mjs', '.cjs', '.css']),
  ]);
  const bad = oversized(files);
  for (const { f, n } of bad) console.error(`✗ ${f}: ${n} dòng (tối đa ${MAX_LINES})`);
  console.warn(`${files.length} tệp mã, ${bad.length} tệp quá dài.`);
  process.exit(bad.length ? 1 : 0);
}
