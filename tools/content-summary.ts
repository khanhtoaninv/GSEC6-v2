// Sinh bảng tóm tắt nội dung để chủ dự án duyệt (Kế hoạch v2 mục 9.2, 12.0 bước 0.5).
// Dùng: pnpm content:summary [mã,mã,…] [--out=đường/dẫn.md] [--title=Tiêu đề]
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { formDef } from '@gsec/content';
import { checkTask, type TaskDoc } from '@gsec/content/private';
import { ROOT, codeOf, loadContent } from './lib/content';

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const only = process.argv.find((a) => /^\d{5}(,\d{5})*$/.test(a))?.split(',');
const out = arg('out') ?? 'Tài liệu/docs/Nội dung đợt 1.md';
const title = arg('title') ?? 'Nội dung đợt 1 — 14 bài chuẩn';

const esc = (s: string) => s.replaceAll('|', '\\|').replaceAll('\n', ' ');
const hint = (h?: string[]) => (h && h.length ? h.map((x, i) => `${i + 1}) ${esc(x)}`).join('<br>') : '—');

/** Phần đáp án và gợi ý theo dạng: mỗi dòng [nhãn, đáp án, gợi ý]. */
function rows(t: TaskDoc): string[][] {
  const b = t.body as Record<string, unknown> & { h?: string[] };
  switch (t.form) {
    case 'choose.matrix':
    case 'choose.bank':
      return t.body.items.map((it, i) => [String(i + 1), it.key, hint(it.h ?? b.h)]);
    case 'choose.noKey':
      return t.body.options.map((o, i) => [String(i + 1), esc(o), 'Không chấm']);
    case 'order.label':
      return t.body.groups.flatMap((g) => [
        [g.name ?? 'Dãy', `Thứ tự ${g.key.join(' – ')}`, hint(g.h)],
        ...g.labels.map((l, i) => [`Vị trí ${i + 1}`, esc(g.sentences[g.key[i] ?? l] ?? ''), hint(g.placeHints?.[i])]),
      ]);
    case 'order.pieces':
      return t.body.items.map((it, i) => [
        String(i + 1),
        [it.key, ...(it.accept ?? [])].map(esc).join('<br>'),
        hint(it.h ?? b.h),
      ]);
    case 'short.blanks':
      return t.body.items.map((it, i) => [String(i + 1), it.accept.map((a) => a.map(esc).join(' / ')).join(' · '), hint(it.h ?? b.h)]);
    case 'short.sentence':
      return t.body.items.map((it, i) => [String(i + 1), it.accept.map(esc).join('<br>'), hint(it.h ?? b.h)]);
    case 'repeat':
      return t.body.units.map((u, i) => [String(i + 1), esc(u.text), [`Trọng tâm: ${u.focus.join(', ')}`, ...u.focus.filter((w) => t.body.tips[w]).map((w) => `Mẹo ${w}: ${esc(t.body.tips[w] as string)}`), ...(u.vi ? [`VI: ${esc(u.vi)}`] : [])].join('<br>')]);
    case 'open.write':
      return t.body.frames.map((f) => [
        esc(f.stem),
        f.rules.map((r) => `${esc(r.label)}: ${r.phrases.map(esc).join(' / ')}`).join('<br>'),
        f.correction ? `${esc(f.correction.en)}<br>${esc(f.correction.vi)} (${f.correction.status})` : '—',
      ]);
    case 'open.talk':
      return [
        ['Question 1', esc(t.body.prompt), `Thời lượng ${esc(t.body.time)}`],
        ['Question 2', esc(t.body.followUp), ''],
        ['Demo notes', t.body.demoNotes.map(esc).join('<br>'), ''],
        ['Tiêu chí', t.body.rubric.map((r) => esc(r.criterion)).join('<br>'), esc(t.body.aiInstructions ?? '')],
      ];
    case 'open.form':
      return [
        ...t.body.fields.map((f) => [
          esc(f.label),
          f.choices ? f.choices.map(esc).join(' / ') : f.kind,
          f.correction ? `${esc(f.correction.en)}<br>${esc(f.correction.vi)} (${f.correction.status})` : '—',
        ]),
        ...(t.body.schools ?? []).map((s) => [
          `Kho: ${esc(s.name)}`,
          `Sự kiện: ${s.facts.map((g) => g.join(' / ')).join('; ')}`,
          `Hoạt động: ${s.activities.map((g) => g.join(' / ')).join('; ')}`,
        ]),
      ];
    case 'open.para':
      return t.body.criteria.map((c) => [
        esc(c.label),
        c.keywords.map((g) => g.map(esc).join(' / ')).join(' + '),
        c.correction ? `${esc(c.correction.en)}<br>${esc(c.correction.vi)} (${c.correction.status})` : '—',
      ]);
    case 'open.dialog':
      return t.body.questions.map((q) => [esc(q.q), `${esc(q.model)}<br>Từ khóa: ${q.keywords.join(' / ')}`, hint(q.h ?? b.h)]);
    case 'open.ask':
      return t.body.fields.map((f) => [
        esc(f.field),
        `Hỏi mẫu: ${esc(f.model)}<br>AI trả lời: ${esc(f.answer)}<br>Từ khóa: ${f.questionKeywords.join(' / ')}`,
        hint(f.h ?? b.h),
      ]);
  }
}

const files = loadContent().filter((f) => !only || only.includes(codeOf(f.data) ?? ''));
const codes = new Set(loadContent().map((f) => codeOf(f.data) ?? ''));
const lines: string[] = [
  `# ${title}`,
  '',
  'Tệp sinh tự động bằng `pnpm content:summary` từ `content/gsec6-u1/`. Không sửa tay: sửa tệp nội dung rồi sinh lại.',
  '',
  'Cách duyệt (Kế hoạch v2 mục 9.2): đọc đề trong sách, so với cột đáp án và gợi ý. Ghi chỗ cần sửa theo mã.',
  'Mọi bài đang gắn cờ giả định (`provisional`); lời sửa ghi `ai_draft` là bản nháp chờ duyệt.',
  '',
];
for (const f of files) {
  const r = checkTask(f.data, { codes });
  if (!r.task) continue;
  const t = r.task;
  const def = formDef(t.form);
  lines.push(`## ${t.code} · ${esc(t.title)}`, '');
  lines.push(`- **Task Form:** ${def.name} (\`${t.form}\`) · khuôn ${def.flow === 'batch' ? 'Cả bài' : 'Từng đơn vị'} · ${t.tag}`);
  lines.push(`- **Lời dẫn:** ${esc(t.intro.heading)}: ${esc(t.intro.body)} · ${esc(t.introVi)}`);
  if (t.link?.saveFor) lines.push(`- **Lưu cho mã:** ${t.link.saveFor}`);
  if (t.link?.from) lines.push(`- **Lấy từ mã:** ${t.link.from}`);
  lines.push('', '| Câu | Đáp án / nội dung | Gợi ý 3 bậc / ghi chú |', '|---|---|---|');
  for (const row of rows(t)) lines.push(`| ${row.join(' | ')} |`);
  const audio = (t.body as { audio?: { segments: { label: string; start: number; end: number; script?: string }[] } }).audio;
  if (audio?.segments.length) {
    lines.push('', '**Script bài nghe** (chỉ hiện cho học sinh ở card kết thúc):', '');
    for (const sg of audio.segments) lines.push(`- (${sg.label}) ${sg.start}–${sg.end} s: ${esc(sg.script ?? '—')}`);
  }
  lines.push('', `**Giả định:** ${t.provisional.notes.map(esc).join(' · ') || '—'}`);
  const blocks = r.issues.filter((i) => i.level === 'block').map((i) => esc(i.message));
  lines.push('', `**Việc chặn xuất bản:** ${blocks.length ? [...new Set(blocks)].join(' · ') : 'không có'}`, '');
}
writeFileSync(join(ROOT, out), lines.join('\n'), 'utf8');
console.warn(`Đã ghi ${out} (${files.length} bài).`);
