// Sinh `Tài liệu/docs/Bản đồ mã nguồn.md`: mỗi tệp mã một dòng, lấy câu chú thích đầu tệp.
// Dùng: pnpm codemap [--check]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT } from './lib/content';
import { writeOrCheck } from './lib/docfile';

const SKIP = new Set(['node_modules', 'dist', 'coverage', '.wrangler', 'migrations', 'meta']);
const EXT = /\.(ts|tsx|mjs|cjs)$/;

function files(dir: string): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      if (SKIP.has(name)) return [];
      const p = join(dir, name);
      if (statSync(p).isDirectory()) return files(p);
      return EXT.test(name) && !/\.(test|d)\.[mc]?tsx?$/.test(name) && !name.endsWith('.d.mts') ? [p] : [];
    });
}

/** Câu đầu của chú thích đầu tiên trong tệp (chú thích mở đầu tệp hoặc của phần chính). */
export function summary(src: string): string {
  const m = /^\s*(?:\/\*\*?\s*\n?\s*\*?\s*([^\n]*)|\/\/\s*([^\n]*))/m.exec(src);
  const line = (m?.[1] ?? m?.[2] ?? '').replace(/\*\/\s*$/, '').trim();
  return line.replaceAll('|', '\\|');
}

const groups = [
  ['apps', 'App và API'],
  ['packages', 'Gói dùng chung'],
  ['tools', 'Công cụ'],
] as const;

const lines = [
  '# Bản đồ mã nguồn',
  '',
  'Tệp sinh tự động bằng `pnpm codemap` từ chú thích đầu mỗi tệp. Không sửa tay. Bản v2 (thay bản sinh từ mã v1).',
  '',
];
for (const [dir, title] of groups) {
  lines.push(`## ${title} (\`${dir}/\`)`, '', '| Tệp | Mô tả |', '|---|---|');
  for (const f of files(join(ROOT, dir))) {
    const rel = relative(ROOT, f).replaceAll('\\', '/');
    lines.push(`| \`${rel}\` | ${summary(readFileSync(f, 'utf8')) || '—'} |`);
  }
  lines.push('');
}
writeOrCheck('Tài liệu/docs/Bản đồ mã nguồn.md', lines.join('\n'));
