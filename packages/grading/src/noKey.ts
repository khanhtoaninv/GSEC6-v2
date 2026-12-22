// Chọn không khóa (Think & Act, 60186): chỉ ghi nhận lựa chọn, không chấm (Spec 8.1).
import { GradingError } from './errors';
import { same } from './labels';

export interface NoKeyBody {
  options: string[];
  allowOther: boolean;
}

export function saveChoice(b: NoKeyBody, choice: string, other?: string): string {
  const picked = b.options.find((o) => same(o, choice));
  if (picked) return picked;
  const text = other?.trim() ?? '';
  if (b.allowOther && text.length > 0) return text;
  throw new GradingError('Lựa chọn không hợp lệ.');
}

export function finishNoKey(choice: string) {
  return { kind: 'saved' as const, items: [], firstCount: 0, total: 0, choice };
}
