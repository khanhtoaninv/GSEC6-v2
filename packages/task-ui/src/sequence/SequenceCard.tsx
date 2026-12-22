// Card của khuôn Từng đơn vị (Spec 5.5, 6.2): một card cho cả bài, thanh ô trên đầu, sửa ngay trong card.
// Dùng chung cho mọi dạng làm từng đơn vị; phần nhập (`children`) do dạng bài đưa vào.
import type { UnitStep } from '@gsec/content';
import { Card, Divider, HintBox, ResultStrip, ReviewPanel, StatusLine, type StatusKind } from '@gsec/ui';
import type { ReactNode } from 'react';
import { BookNote } from '../common/BookNote';
import { Tag } from '../common/Tag';
import { tx, type Texts } from '../common/text';
import { unitCells, type DoneUnit } from './model';

export interface SequenceView {
  at: number;
  done: DoneUnit[];
  step: UnitStep | null;
  status: { kind: StatusKind; text?: string };
  viewing: number | null;
  pick: (i: number) => void;
}

export function SequenceCard({ unit, total, view, texts, children }: { unit: string; total: number; view: SequenceView; texts: Texts; children: ReactNode }) {
  const { at, done, step, status, viewing } = view;
  const over = at >= total;
  const shown = viewing ?? at;
  const reviewed = viewing === null ? undefined : done[viewing];
  return (
    <Card
      title={shown < total ? `${unit} ${shown + 1}` : tx(texts, 'common.yourAnswers')}
      aside={shown < total ? `${shown + 1}/${total}` : tx(texts, 'common.items', { n: total })}
      data-testid="unit-card"
    >
      <ResultStrip cells={unitCells(total, done, at, viewing)} columns={total} onPick={view.pick} />
      {reviewed && <ReviewPanel rows={[{ label: <Tag label={reviewed.label} texts={texts} />, value: reviewed.answer }]} />}
      {over && <p className="g-help">{tx(texts, 'common.lookBack')}</p>}
      {/* Xem lại thì chỉ ẩn phần đang làm, không gỡ: chữ gõ dở và bước sửa còn nguyên khi quay về. */}
      {!over && (
        <div className="t-unit" hidden={viewing !== null}>
          {step && (
            <>
              {step.tryNo >= 4 && <BookNote texts={texts} />}
              <HintBox key={`${step.item}-${step.tryNo}`} hint={step.hint} vi={step.vi} viLabel={tx(texts, 'common.vi')} count={`${Math.min(3, step.tryNo - 1)}/3`} />
              <Divider />
            </>
          )}
          {children}
          <StatusLine kind={status.kind} text={status.text} />
        </div>
      )}
    </Card>
  );
}
