// Ô nhiều dòng của đoạn văn và bài nói (Spec 8.5): tắt trợ giúp bàn phím như ô một dòng, đếm từ chỉ để nhắc.
/** Ô nhiều dòng cao theo chữ; `count` là dòng đếm từ, chỉ nhắc. */
export function TextArea({ label, value, onChange, placeholder, maxLength, count, missing = false }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string | undefined; maxLength?: number | undefined; count?: string | undefined; missing?: boolean }) {
  return (
    <div className="g-area">
      <textarea
        className={missing ? 'g-field g-field--area g-field--missing' : 'g-field g-field--area'}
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
