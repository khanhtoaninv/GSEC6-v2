// `pnpm run check` (Mức 2, Kế hoạch v2 mục 6): chạy lần lượt mọi cổng chất lượng, dừng ở lỗi đầu tiên.
// Bảo mật thư viện (`pnpm audit`) và quét bí mật (gitleaks ở CI) chạy riêng.
import { spawnSync } from 'node:child_process';

export const STEPS = [
  ['Kiểu (tsc strict)', 'typecheck'],
  ['Lint (0 cảnh báo)', 'lint'],
  ['Độ dài tệp (≤ 450 dòng)', 'filesize'],
  ['Màu chỉ ở packages/ui', 'colors'],
  ['Luật phụ thuộc', 'deps'],
  ['Kiểm thử + độ phủ', 'test:cov'],
  ['Nội dung qua lược đồ', 'content:check'],
  ['Build', 'build'],
  ['Không lộ đáp án trong bản build học sinh', 'secrets:bundle'],
  ['Bản đồ mã khớp', 'codemap', '--check'],
  ['Danh mục chữ khớp', 'texts:doc', '--check'],
  ['Ma trận phủ trường khớp', 'coverage:doc', '--check'],
];

if (import.meta.main) {
  const pnpm = process.env.npm_execpath;
  const started = Date.now();
  for (const [label, script, ...args] of STEPS) {
    process.stderr.write(`\n▶ ${label}\n`);
    // pnpm có thể là tệp .exe (bản cài độc lập) hoặc tệp JS chạy bằng Node.
    const runArgs = ['run', '--silent', script, ...args];
    const isJs = pnpm && /\.[cm]?js$/.test(pnpm);
    const cmd = isJs ? process.execPath : (pnpm ?? 'pnpm');
    const argv = isJs ? [pnpm, ...runArgs] : runArgs;
    const r = spawnSync(cmd, argv, { stdio: 'inherit' });
    if (r.status !== 0) {
      process.stderr.write(`\n✗ Dừng ở bước: ${label}\n`);
      process.exit(r.status ?? 1);
    }
  }
  process.stderr.write(`\n✓ Đạt ${STEPS.length} bước trong ${Math.round((Date.now() - started) / 1000)} giây.\n`);
}
