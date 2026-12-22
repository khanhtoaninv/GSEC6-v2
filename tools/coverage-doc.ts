// Sinh `Tài liệu/docs/Ma trận phủ trường Task Form.md` (Spec 13.1c): mọi trường của lược đồ 14 Task Form so với ô trong
// trình soạn, kèm số mã đang có dữ liệu. Còn trường thiếu ô thì lệnh thất bại.
// Dùng: pnpm coverage:doc [--check]
import { FORM_DEFS } from '@gsec/content';
import { coverageOf, hasData } from '@gsec/content/private';
import { loadContent } from './lib/content';
import { writeOrCheck } from './lib/docfile';

const KIND: Record<string, string> = {
  text: 'Chữ',
  number: 'Số',
  flag: 'Bật tắt',
  select: 'Chọn một',
  pick: 'Chọn từ danh sách của bài',
  modes: 'Cách nhập',
  chips: 'Chip',
  groups: 'Nhóm chip',
  hint: 'Gợi ý 3 bậc',
  correction: 'Lời sửa có trạng thái',
  dict: 'Bảng tên và giá trị',
  audio: 'Audio chia đoạn',
  sim: 'Dữ liệu giả lập',
  orderRows: 'Bảng câu theo thứ tự',
  blanks: 'Chip theo chỗ trống',
  list: 'Bảng dòng',
  section: 'Phần riêng của trình soạn',
};

const docs = loadContent().map((f) => f.data as { form: string });
const forms = FORM_DEFS.map((d) => ({ def: d, rows: coverageOf(d.id), docs: docs.filter((x) => x.form === d.id) }));
const all = forms.flatMap((f) => f.rows);
const missing = forms.flatMap((f) => f.rows.filter((r) => !r.kind && !r.exempt).map((r) => `${f.def.id} ${r.path}`));

const lines = [
  '# Ma trận phủ trường Task Form',
  '',
  'Tệp sinh tự động bằng `pnpm coverage:doc` từ lược đồ (`packages/content/src/forms/`) và khai báo ô (`forms/<dạng>/editor.ts`). Không sửa tay.',
  '',
  '- **Ô trong trình soạn**: kiểu ô sửa trường này; trường không có ô phải ghi lý do đã chốt trong Spec.',
  '- **Có dữ liệu**: số mã trong các tệp nội dung ban đầu đang dùng trường này.',
  '',
  `**Tổng: ${all.length} trường, ${all.filter((r) => r.kind).length} có ô, ${all.filter((r) => r.exempt).length} ngoại lệ đã chốt, ${missing.length} thiếu ô.**`,
  '',
];
for (const f of forms) {
  lines.push(`## ${f.def.name} (\`${f.def.id}\`, ${f.docs.length} mã)`, '', '| Trường | Đường dẫn | Ô trong trình soạn | Có dữ liệu |', '|---|---|---|---|');
  for (const r of f.rows) {
    const cell = r.kind ? (KIND[r.kind] ?? r.kind) : r.exempt ? `Không: ${r.exempt}` : '**✗ thiếu ô**';
    const n = f.docs.filter((d) => hasData(d, r.path)).length;
    lines.push(`| ${r.kind ? r.label : '—'} | \`${r.path}\` | ${cell} | ${n ? `${n}/${f.docs.length}` : '—'} |`);
  }
  lines.push('');
}
if (missing.length > 0) {
  console.error(`✗ Trường chưa có ô trong trình soạn:\n${missing.join('\n')}`);
  process.exit(1);
}
writeOrCheck('Tài liệu/docs/Ma trận phủ trường Task Form.md', lines.join('\n'));
