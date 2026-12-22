// Ô nhập mã lớp 6 ký tự (Spec 10.4a mục 7b): một ô nhập thật phủ lên 6 ô vẽ, nên dán cả mã và bàn phím máy đều chạy.
import { CLASS_CODE } from '@gsec/codes';

/** Giữ chữ và số, đổi thành chữ hoa, tối đa 6 ký tự. */
export const cleanCode = (s: string) =>
  s
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CLASS_CODE.length);

export function CodeInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div className="codebox">
      {Array.from({ length: CLASS_CODE.length }, (_, i) => (
        <span key={i} className={i === value.length ? 'codebox__cell codebox__cell--cur' : 'codebox__cell'} aria-hidden="true">
          {value[i] ?? ''}
        </span>
      ))}
      <input
        className="codebox__input"
        value={value}
        aria-label={label}
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        onChange={(e) => onChange(cleanCode(e.target.value))}
      />
    </div>
  );
}
