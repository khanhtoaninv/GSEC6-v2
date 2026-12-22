// Mảnh hiển thị lời nói và điểm trong card (Spec 5.5, 6.2, 8.4): cặp hội thoại, khối You said, điểm trần cạnh mic.
import type { ReactNode } from 'react';

/** Xem lại hội thoại (`order`: ai nói trước): vạch dọc hai bên, không dùng bóng thoại để khỏi nhầm với khung chat (Spec 5.5). */
export function DialogPair({ order = 'coach', coach, you }: { order?: 'coach' | 'you'; coach: { label: string; text: ReactNode }; you: { label: string; text: ReactNode; example?: boolean } }) {
  const left = <Side who="coach" label={coach.label} text={coach.text} />;
  const right = <Side who={you.example ? 'example' : 'you'} label={you.label} text={you.text} />;
  return (
    <div className="g-dialog">
      {order === 'coach' && left}
      {right}
      {order === 'you' && left}
    </div>
  );
}
function Side({ who, label, text }: { who: 'coach' | 'you' | 'example'; label: string; text: ReactNode }) {
  return (
    <div className={`g-side g-side--${who}`}>
      <span className="g-side__label">{label}</span>
      <p>{text}</p>
    </div>
  );
}

/** Câu chưa đạt gần nhất của học sinh ở bước sửa: nhãn nhỏ, vạch xám bên trái, không khung. */
export function SaidQuote({ label, text }: { label: string; text: string }) {
  return (
    <div className="g-quote">
      <span className="g-quote__label">{label}</span>
      <p>{text}</p>
    </div>
  );
}

/** Điểm một lần đọc: số trần, xanh khi đạt, cam khi chưa; chữ đạt hay chưa nằm ở dòng trạng thái. */
export function Score({ value, ok, label }: { value: number; ok: boolean; label: string }) {
  return (
    <span className={ok ? 'g-score g-score--ok' : 'g-score'} role="img" aria-label={label}>
      {value}
    </span>
  );
}
