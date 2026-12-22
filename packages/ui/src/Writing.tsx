// Thành phần của bài mở (Spec 8.5; Bộ tiêu chuẩn D5): ô nhiều dòng có đếm từ, mic nhỏ 32px, dải tiêu chí, card nguồn.
import { useState, type ReactNode } from 'react';
import { IconButton } from './Button';
import { Card } from './Card';
import { Check, Mic, Square } from './icons';

export const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Ô nhiều dòng cao theo chữ; `count` là dòng đếm từ, chỉ nhắc. */
export function TextArea({ label, value, onChange, placeholder, maxLength, count }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; maxLength?: number; count?: string }) {
  return (
    <div className="g-area">
      <textarea
        className="g-field g-field--area"
        rows={5}
        aria-label={label}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => onChange(e.target.value)}
      />
      {count && <p className="g-area__count">{count}</p>}
    </div>
  );
}

/** Mic nhỏ cạnh một ô của biểu mẫu. */
export function MicButton({ recording, label, disabled = false, onClick }: { recording: boolean; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <IconButton surface="phone" tier="secondary" label={label} aria-pressed={recording} disabled={disabled} onClick={onClick}>
      {recording ? <Square size={14} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}
    </IconButton>
  );
}

/** Dải tiêu chí thay dải câu (60165): ✓ xanh khi có, • cam khi thiếu, viền xám khi chưa chấm. */
export function CriteriaStrip({ items, labels }: { items: { text: string; met: boolean | null }[]; labels: { met: string; missing: string } }) {
  return (
    <ul className="g-criteria" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map((c, i) => (
        <li key={i} className={c.met === null ? 'g-cell' : c.met ? 'g-cell g-cell--ok' : 'g-cell g-cell--fixed'}>
          {c.met !== null && (c.met ? <Check size={14} aria-hidden="true" /> : <span aria-hidden="true">•</span>)}
          <span>{c.text}</span>
          {c.met !== null && <span className="g-sr">{c.met ? labels.met : labels.missing}</span>}
        </li>
      ))}
    </ul>
  );
}

export interface SourceLine {
  /** Nhãn của dòng ở kiểu thẻ. */
  label?: string;
  text: string;
}

/** Card nguồn của Study with AI: danh sách câu, thẻ "Nhãn: nội dung", hoặc một đoạn; thu gọn được. */
export function SourceCard({ title, tag, note, look, lines, labels }: { title: string; tag: string; note: string; look: 'list' | 'cards' | 'paragraph'; lines: SourceLine[]; labels: { show: string; hide: string } }) {
  const [open, setOpen] = useState(true);
  const body: Record<typeof look, () => ReactNode> = {
    list: () => (
      <ol className="g-source">
        {lines.map((l, i) => (
          <li key={i}>{l.text}</li>
        ))}
      </ol>
    ),
    cards: () => (
      <dl className="g-source g-source--cards">
        {lines.map((l, i) => (
          <div key={i}>
            {l.label && <dt>{l.label}</dt>}
            <dd>{l.text}</dd>
          </div>
        ))}
      </dl>
    ),
    paragraph: () => <p className="g-source">{lines.map((l) => l.text).join(' ')}</p>,
  };
  return (
    <Card
      title={title}
      aside={
        <>
          {tag}
          <button type="button" className="g-link" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? labels.hide : labels.show}
          </button>
        </>
      }
      data-testid="source-card"
    >
      {open && body[look]()}
      <p className="g-help">{note}</p>
    </Card>
  );
}
