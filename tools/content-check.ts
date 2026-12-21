// Kiểm mọi tệp nội dung qua lược đồ và Spec 13.3 (Kế hoạch v2 mục 6: chặn khi có lỗi cấu trúc).
// Việc chặn xuất bản chỉ in ra, không làm lệnh thất bại: bài nháp được phép còn việc chặn.
// Dùng: pnpm content:check [--target=production]
import { checkTask } from '@gsec/content/private';
import { codeOf, loadContent } from './lib/content';

const target = process.argv.find((a) => a.startsWith('--target='))?.slice(9) as
  | 'dev'
  | 'staging'
  | 'production'
  | undefined;

const files = loadContent();
const codes = new Set(files.map((f) => codeOf(f.data)).filter((c): c is string => c !== undefined));
let errors = 0;
let blocked = 0;
const seen = new Map<string, string>();

for (const f of files) {
  const code = codeOf(f.data) ?? '?';
  const r = checkTask(f.data, { codes, target: target ?? 'staging' });
  if (!f.path.endsWith(`/${code}.json`)) {
    console.error(`✗ ${f.path}: tên tệp phải là ${code}.json`);
    errors++;
  }
  if (seen.has(code)) {
    console.error(`✗ ${f.path}: trùng mã ${code} với ${seen.get(code)}`);
    errors++;
  }
  seen.set(code, f.path);
  const errs = r.issues.filter((i) => i.level === 'error');
  const blocks = r.issues.filter((i) => i.level === 'block');
  errors += errs.length;
  if (blocks.length > 0) blocked++;
  for (const i of errs) console.error(`✗ ${code} ${i.path}: ${i.message}`);
  for (const i of blocks) console.warn(`• ${code} ${i.path}: ${i.message}`);
}

console.warn(
  `\n${files.length} tệp · ${errors} lỗi cấu trúc · ${blocked} tệp còn việc chặn xuất bản (${target ?? 'staging'})`,
);
process.exit(errors > 0 ? 1 : 0);
