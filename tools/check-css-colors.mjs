// Màu chỉ khai báo trong packages/ui (Kế hoạch v2 mục 7.1): chặn mã màu hex trong CSS khác.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, walkFiles } from './lib/walk.mjs';

const HEX = /#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/g;

if (import.meta.main) {
  const files = [...walkFiles(join(ROOT, 'apps'), ['.css']), ...walkFiles(join(ROOT, 'packages'), ['.css'])].filter(
    (f) => !f.startsWith('packages/ui/src/tokens.css'),
  );
  let bad = 0;
  for (const f of files) {
    readFileSync(join(ROOT, f), 'utf8')
      .split('\n')
      .forEach((line, i) => {
        for (const m of line.matchAll(HEX)) {
          console.error(`✗ ${f}:${i + 1}: màu cứng ${m[0]} — dùng biến token của packages/ui`);
          bad++;
        }
      });
  }
  console.warn(`${files.length} tệp CSS, ${bad} màu cứng.`);
  process.exit(bad ? 1 : 0);
}
