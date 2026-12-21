// Chặn khi bản build App học sinh chứa đáp án (Kế hoạch v2 mục 6). Chạy sau `pnpm build`.
// Dùng: pnpm secrets:bundle [--dir=apps/student/dist]
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { privateStrings, scanBundle } from './lib/bundleSecrets';
import { ROOT, loadContent } from './lib/content';

const dir = join(ROOT, process.argv.find((a) => a.startsWith('--dir='))?.slice(6) ?? 'apps/student/dist');
if (!existsSync(dir)) {
  console.error(`✗ Không thấy ${dir}: chạy pnpm build trước.`);
  process.exit(1);
}
const secrets = privateStrings(loadContent().map((f) => f.data));
const findings = scanBundle(dir, secrets);
for (const f of findings) console.error(`✗ ${f.file}: ${f.what}`);
console.warn(`Đã dò ${secrets.length} chuỗi riêng trong bản build học sinh: ${findings.length} chỗ lộ.`);
process.exit(findings.length ? 1 : 0);
