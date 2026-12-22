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

export function Tag({ label, texts }: { label: TryLabel; texts: Texts }) {
  return <span className={`t-tag t-tag--${TAG_TONE[label]}`}>{tx(texts, `tag.${label}`)}</span>;
}
