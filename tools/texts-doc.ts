// Sinh `Tài liệu/docs/Danh mục chữ Task Form.md` từ packages/content (chữ mặc định lớp 1 và 2).
// Dùng: pnpm texts:doc [--check]
import { CHAT_TEXTS, FORM_DEFS, FORM_TEXTS, TEXT_GROUPS, formTextKeys, varsOf } from '@gsec/content';
import { writeOrCheck } from './lib/docfile';

const esc = (s: string) => s.replaceAll('|', '\\|');
const vars = (t: string) => varsOf(t).map((v) => `\`{${v}}\``).join(', ') || '—';
const params = (p: object) =>
  Object.entries(p)
    .map(([k, v]) => `${k} = ${typeof v === 'string' ? v : JSON.stringify(v)}`)
    .join('; ') || '—';

const formKeys = Object.keys(FORM_TEXTS);
const lines = [
  '# Danh mục chữ Task Form',
  '',
  'Tệp sinh tự động bằng `pnpm texts:doc` từ `packages/content/src/public/texts/`. Không sửa tay.',
  '',
  'Chữ mặc định lấy từ danh mục của v1, rà theo Spec v2 ngày 2026-12-21. Admin sửa ở Task Form (lớp 2) hoặc ghi đè',
  'theo bài (lớp 3); câu Coach chung sửa ở Cấu hình (lớp 1). Chữ sửa phải giữ đủ biến `{…}` và chỉ dùng thẻ `<b>`.',
  '',
  `Tổng: ${formKeys.length} khóa chữ dạng bài, ${Object.keys(CHAT_TEXTS).length} câu Coach chung.`,
  '',
  '## Task Form dùng nhóm chữ nào',
  '',
  '| Task Form | Mã dạng | Khuôn · chấm | Nhóm chữ | Số khóa | Tham số |',
  '|---|---|---|---|---|---|',
  ...FORM_DEFS.map(
    (d) =>
      `| ${d.name} | \`${d.id}\` | ${d.flow} · ${d.grading} | ${d.textGroups.join(', ')} | ${formTextKeys(d.textGroups).length} | ${esc(params(d.params))} |`,
  ),
  '',
  '## Chữ dạng bài (lớp 2, Task Form)',
  '',
];
for (const [group, label] of Object.entries(TEXT_GROUPS)) {
  lines.push(`### Nhóm \`${group}\` · ${label}`, '', '| Khóa | Chữ mặc định | Biến | Hiện ở đâu |', '|---|---|---|---|');
  for (const key of formKeys.filter((k) => k.startsWith(`${group}.`))) {
    const [text, note] = FORM_TEXTS[key as keyof typeof FORM_TEXTS];
    lines.push(`| \`${key}\` | ${esc(text)} | ${vars(text)} | ${esc(note)} |`);
  }
  lines.push('');
}
lines.push('## Câu Coach chung (lớp 1, Cấu hình)', '', '| Khóa | Chữ mặc định | Biến | Hiện ở đâu |', '|---|---|---|---|');
for (const [key, [text, note]] of Object.entries(CHAT_TEXTS)) lines.push(`| \`${key}\` | ${esc(text)} | ${vars(text)} | ${esc(note)} |`);
lines.push('');
writeOrCheck('Tài liệu/docs/Danh mục chữ Task Form.md', lines.join('\n'));
