// Đọc tệp nội dung trong content/.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

export const ROOT = join(import.meta.dirname, '..', '..');
export const CONTENT_DIR = join(ROOT, 'content');

export interface ContentFile {
  path: string;
  data: unknown;
}

/** Đọc mọi tệp `.json` trong `content/` (đệ quy), sắp theo đường dẫn. */
export function loadContent(dir = CONTENT_DIR): ContentFile[] {
  const out: ContentFile[] = [];
  const visit = (d: string) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) visit(p);
      else if (name.endsWith('.json')) {
        out.push({ path: relative(ROOT, p).replaceAll('\\', '/'), data: JSON.parse(readFileSync(p, 'utf8')) });
      }
    }
  };
  visit(dir);
  return out;
}

export function codeOf(data: unknown): string | undefined {
  return typeof data === 'object' && data !== null && 'code' in data ? String(data.code) : undefined;
}
