// Khung chung của hai card First try và Try again trong khuôn Cả bài (Spec 6.1, 7.2).
import type { ItemResult, RepairStep } from '@gsec/content';
import { Card, Divider, Guide, HintBox, StatusLine, type StatusKind } from '@gsec/ui';
import type { ReactNode } from 'react';
import { tx, type Texts } from '../common/text';

export function FirstTryFrame({ results, texts, scoreKey, children }: { results: ItemResult[]; texts: Texts; scoreKey: string; children: ReactNode }) {
  const ok = results.filter((r) => r.ok).length;
  return (
    <Card title={tx(texts, 'common.firstTry')} aside={tx(texts, scoreKey, { ok, total: results.length })} data-testid="first-try-card">
      {children}
    </Card>
  );
}

/** Hướng dẫn → ô gợi ý → đường kẻ → vùng nhập → dòng trạng thái. */
export function RepairCard({
  step,
  where,
  cue,
  status,
  busy,
  texts,
  children,
}: {
  step: RepairStep;
  /** Chỗ đang sửa: "Item 2", "Conversation A · Place 2". */
  where: string;
  cue: string;
  status: { kind: StatusKind; text?: string };
  busy: boolean;
  texts: Texts;
  children: ReactNode;
}) {
  const aside = step.count > 1 ? `${where} · ${tx(texts, 'common.of', { index: step.order, total: step.count })}` : where;
  return (
    <Card title={tx(texts, 'common.tryAgain')} aside={aside} data-testid="try-again-card">
      <Guide text={cue} />
      <HintBox key={`${step.item}-${step.tryNo}`} hint={step.hint} vi={step.vi} viLabel={tx(texts, 'common.vi')} count={`${Math.min(3, step.tryNo - 1)}/3`} />
      <Divider />
      <fieldset className="t-fieldset" disabled={busy}>
        {children}
      </fieldset>
      <StatusLine kind={status.kind} text={status.text} />
    </Card>
  );
}
