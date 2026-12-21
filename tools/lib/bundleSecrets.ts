// Dò dấu hiệu lộ đáp án trong bản build.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { TaskDoc, toPublic } from '@gsec/content/private';

/**
 * Tìm dấu hiệu lộ đáp án trong bản build của App học sinh (Kế hoạch v2 mục 6):
 * 1) tên trường chỉ phần riêng mới có (đặc trưng, không trùng tên thuộc tính của React/DOM);
 * 2) mọi chuỗi chỉ nằm ở phần riêng của tệp nội dung (đáp án, câu đầy đủ, câu mẫu, lời sửa…).
 */
export const PRIVATE_IDENTIFIERS = [
  'fullLines',
  'placeHints',
  'questionKeywords',
  'aiInstructions',
  'checkNote',
  'demoSay',
];

/**
 * Chuỗi có trong Task đầy đủ nhưng không có trong bản công khai, đủ đặc trưng để dò:
 * cụm có dấu cách và ≥ 8 ký tự, hoặc từ đơn ≥ 16 ký tự (bỏ từ thường như "activity").
 */
export function privateStrings(docs: unknown[]): string[] {
  const out = new Set<string>();
  for (const raw of docs) {
    const doc = TaskDoc.parse(raw);
    const pub = new Set(strings(toPublic(doc)));
    for (const s of strings(doc)) if (distinctive(s) && !pub.has(s)) out.add(s);
  }
  return [...out];
}

function distinctive(s: string): boolean {
  const t = s.trim();
  return (t.length >= 8 && /\s/.test(t)) || t.length >= 16;
}

function strings(v: unknown): string[] {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap(strings);
  if (v && typeof v === 'object') return Object.values(v).flatMap(strings);
  return [];
}

export interface Finding {
  file: string;
  what: string;
}

export function scanBundle(dir: string, secrets: string[]): Finding[] {
  const findings: Finding[] = [];
  const visit = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      if (statSync(p).isDirectory()) visit(p);
      else if (/\.(js|mjs|html|json|map)$/.test(name)) {
        const text = readFileSync(p, 'utf8');
        for (const id of PRIVATE_IDENTIFIERS) if (text.includes(id)) findings.push({ file: p, what: `trường ${id}` });
        for (const s of secrets) {
          const escaped = JSON.stringify(s).slice(1, -1);
          if (text.includes(s) || text.includes(escaped)) findings.push({ file: p, what: `chuỗi "${s.slice(0, 40)}"` });
        }
      }
    }
  };
  visit(dir);
  return findings;
}
