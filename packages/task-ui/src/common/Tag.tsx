// Nhãn lượt của một câu (Spec 7.1): 1st try ✓ xanh, 2nd–3rd cam, từ 4 đỏ nhạt, Kept/Practise xám.
import type { TryLabel } from '@gsec/content';
import { tx, type Texts } from './text';

const TAG_TONE: Record<TryLabel, string> = {
  first: 'ok',
  second: 'fixed',
  third: 'fixed',
  fourthPlus: 'late',
  ready: 'ok',
  improved: 'fixed',
  kept: 'kept',
  practise: 'kept',
  notChecked: 'kept',
};

/** `text` thay chữ của nhãn, giữ màu theo nhãn. */
export function Tag({ label, texts, text }: { label: TryLabel; texts: Texts; text?: string }) {
  return <span className={`t-tag t-tag--${TAG_TONE[label]}`}>{text ?? tx(texts, `tag.${label}`)}</span>;
}
