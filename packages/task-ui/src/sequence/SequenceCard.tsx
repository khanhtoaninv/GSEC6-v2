// Card của khuôn Từng đơn vị (Spec 5.5, 6.2): một card cho cả bài, thanh ô trên đầu, sửa ngay trong card.
// Dùng chung cho mọi dạng làm từng đơn vị; phần đề, phần sửa và phần nhập do dạng bài đưa vào.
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

/** Số ô mỗi hàng khi ô có thêm điểm; ô hẹp hơn thì điểm và dấu không đủ chỗ. */
const WIDE = 5;

export function SequenceCard({
  title,
  total,
  view,
  texts,
  lookBack = 'common.lookBack',
  scored = false,
  bookNote = false,
  strip,
  note,
  prompt,
  fixing,
  review,
  children,
}: {
  title: (n: number) => string;
  total: number;
  view: SequenceView;
  texts: Texts;
  lookBack?: string;
  /** Ô đã xong hiện điểm (Nói theo mẫu). */
  scored?: boolean;
  /** Từ lần sửa thứ 3 nhắc mở sách (bài gõ đáp án). */
  bookNote?: boolean;
  /** Bài một đơn vị (60165): dải riêng thay cho thanh ô; xong thì hiện luôn phần xem lại. */
  strip?: ReactNode;
  /** Chữ nhỏ cuối card, ví dụ "AI is simulated". */
  note?: string | undefined;
  /** Phần đề cố định, vẫn hiện khi sửa. */
  prompt?: ReactNode;
  /** Phần đầu bước sửa, trên ô gợi ý: hướng dẫn và You said. */
  fixing?: ReactNode;
  /** Nội dung xem lại; không có thì hiện nhãn và câu trả lời. */
  review?: ((d: DoneUnit, i: number) => ReactNode) | undefined;
  children: ReactNode;
}) {
  const { at, done, step, status, viewing } = view;
  const over = at >= total;
  const shown = viewing ?? at;
  const single = strip !== undefined;
  const reviewing = single && over ? 0 : viewing;
  const reviewed = reviewing === null ? undefined : done[reviewing];
  const columns = scored && total > WIDE ? Math.ceil(total / 2) : total;
  return (
    <Card
      title={single || shown < total ? title(Math.min(shown, total - 1) + 1) : tx(texts, 'common.yourAnswers')}
      aside={single ? undefined : shown < total ? `${shown + 1}/${total}` : total === 1 ? tx(texts, 'common.oneItem') : tx(texts, 'common.items', { n: total })}
      data-testid="unit-card"
    >
      {strip ?? <ResultStrip cells={unitCells(total, done, at, viewing, scored)} columns={columns} onPick={view.pick} />}
      {reviewed && reviewing !== null && (review ? review(reviewed, reviewing) : <ReviewPanel rows={[{ label: <Tag label={reviewed.label} texts={texts} />, value: reviewed.answer }]} />)}
      {over && !single && <p className="g-help">{tx(texts, lookBack)}</p>}
      {/* Xem lại thì chỉ ẩn phần đang làm, không gỡ: chữ gõ dở và bước sửa còn nguyên khi quay về. */}
      {!over && (
        <div className="t-unit" hidden={viewing !== null}>
          {prompt}
          {step && (
            <>
              {fixing}
              {bookNote && step.tryNo >= 4 && <BookNote texts={texts} />}
              <HintBox key={`${step.item}-${step.tryNo}`} hint={step.hint} vi={step.vi} viLabel={tx(texts, 'common.vi')} count={`${step.ai ? `${tx(texts, 'open.ai')} · ` : ''}${Math.min(3, step.tryNo - 1)}/3`} />
              <Divider />
            </>
          )}
          {children}
          <StatusLine kind={status.kind} text={status.text} />
          {note && <p className="t-small t-note">{note}</p>}
        </div>
      )}
    </Card>
  );
}
