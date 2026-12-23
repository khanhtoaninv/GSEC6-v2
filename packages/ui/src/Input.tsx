// Vùng nhập dùng chung (Spec 5.2, 6.2): ô chữ 44px, bộ chuyển Speak/Type 32px, nút ghi âm 64px, ô You said.
import type { InputHTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { IconButton } from './Button';
import { TextArea } from './TextArea';
import { Keyboard, Mic, Reset, Square } from './icons';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'className' | 'type'> {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Bấm Enter (nút Next/Go trên bàn phím điện thoại). */
  onEnter?: (() => void) | undefined;
  /** Viền cam lúc nhắc còn trống. */
  missing?: boolean;
}

/** Ô chữ của bài làm: tắt mọi trợ giúp của bàn phím (tự viết hoa, tự sửa, gợi ý) để không làm bài hộ học sinh. */
export function TextField({ label, value, onChange, onEnter, missing = false, ...rest }: TextFieldProps) {
  return (
    <input
      type="text"
      className={missing ? 'g-field g-field--missing' : 'g-field'}
      aria-label={label}
      value={value}
      autoCapitalize="none"
      autoCorrect="off"
      autoComplete="off"
      spellCheck={false}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
        e.preventDefault();
        onEnter?.();
      }}
      {...rest}
    />
  );
}

export type EntryMode = 'speak' | 'type';

/** Bộ chuyển Speak/Type: đổi tại chỗ, chỉ thay vùng nhập. */
export function ModeSwitch({ mode, labels, onChange, disabled = false }: { mode: EntryMode; labels: Record<EntryMode, string>; onChange: (m: EntryMode) => void; disabled?: boolean }) {
  const icon: Record<EntryMode, ReactNode> = { speak: <Mic size={16} aria-hidden="true" />, type: <Keyboard size={16} aria-hidden="true" /> };
  return (
    <div className="g-modes" role="group">
      {(['speak', 'type'] as const).map((m) => (
        <button key={m} type="button" className={m === mode ? 'g-mode g-mode--on' : 'g-mode'} aria-pressed={m === mode} disabled={disabled} onClick={() => onChange(m)}>
          {icon[m]}
          {labels[m]}
        </button>
      ))}
    </div>
  );
}

/** Nút ghi âm tròn 64px, chữ trạng thái nhỏ bên dưới (luôn giữ chỗ). `left`, `right`: điểm và nút nghe lại (Spec 8.4). */
export function RecordButton({
  recording,
  label,
  text,
  disabled = false,
  left,
  right,
  onClick,
}: {
  recording: boolean;
  label: string;
  text: string;
  disabled?: boolean;
  left?: ReactNode;
  right?: ReactNode;
  onClick: () => void;
}) {
  return (
    <div className={recording ? 'g-record g-record--on' : 'g-record'}>
      <div className="g-record__row">
        <div className="g-record__side">{left}</div>
        <IconButton surface="phone" tier="record" variant={recording ? 'normal' : 'pri'} label={label} aria-pressed={recording} disabled={disabled} onClick={onClick}>
          {recording ? <Square size={24} aria-hidden="true" /> : <Mic size={28} aria-hidden="true" />}
        </IconButton>
        <div className="g-record__side">{right}</div>
      </div>
      <p className="g-record__text" role={recording ? 'timer' : 'status'}>
        {text}
      </p>
    </div>
  );
}

/** Ô "You said" sửa được: Again (thu lại) và nút xác nhận; chỉ sau khi xác nhận mới chấm (Spec 6.2). */
export function SaidBox({
  labels,
  value,
  maxLength,
  busy = false,
  area,
  replay,
  onChange,
  onAgain,
  onConfirm,
}: {
  labels: { said: string; hint?: string; again: string; confirm: string };
  value: string;
  maxLength?: number;
  busy?: boolean;
  /** Ô nhiều dòng cho đoạn văn và bài nói; `count` là dòng đếm từ. */
  area?: { count?: string } | undefined;
  /** Nút nghe lại bản thu; không có bản thu thì bỏ. */
  replay?: ReactNode;
  onChange: (value: string) => void;
  onAgain: () => void;
  onConfirm: () => void;
}) {
  const ready = value.trim() !== '';
  return (
    <div className="g-said">
      <span className="g-said__label">
        {labels.said}
        {labels.hint && ` · ${labels.hint}`}
      </span>
      {area ? (
        <TextArea label={labels.said} value={value} maxLength={maxLength} count={area.count} onChange={onChange} />
      ) : (
        <TextField label={labels.said} value={value} maxLength={maxLength} enterKeyHint="send" onChange={onChange} onEnter={ready && !busy ? onConfirm : undefined} />
      )}
      <div className="g-said__actions">
        <IconButton surface="phone" tier="main" label={labels.again} disabled={busy} onClick={onAgain}>
          <Reset size={18} aria-hidden="true" />
        </IconButton>
        {replay}
        <button type="button" className="g-btn g-btn--phone-main g-btn--pri" disabled={!ready || busy} aria-busy={busy} onClick={onConfirm}>
          {labels.confirm}
        </button>
      </div>
    </div>
  );
}

/** Bảng xem lại một câu đã xong: chỉ xem, không có nút Back (dải ô là điều hướng duy nhất). */
export function ReviewPanel({ rows }: { rows: { label: ReactNode; value: ReactNode }[] }) {
  return (
    <dl className="g-review">
      {rows.map((r, i) => (
        <div key={i}>
          <dt>{r.label}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
