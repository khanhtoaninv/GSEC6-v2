// Card kết thúc (Spec 4.3; Bộ tiêu chuẩn A5): "xxxxx complete ✓", Congratulations!/Saved!, See details, Script, Reset.
import type { Finish } from '@gsec/content';
import { Avatar, Card, Disclosure, Icons, Rich, ScriptView } from '@gsec/ui';
import { useEffect, useMemo } from 'react';
import { playerOf, type PlayerCtx } from './player';
import { Tag } from './Tag';
import { tx, type Texts } from './text';

/** Dòng nhỏ của bài mở: đã lưu cho mã nào; bài nói thì lời khen. Không bao giờ có số điểm (B7). */
const SAVERS = ['write', 'para', 'form'] as const;
function openLine(f: Finish, texts: Texts): string {
  const group = SAVERS.find((g) => texts[`${g}.caption`] !== undefined);
  if (!group) return f.items.some((i) => i.label === 'kept') ? '' : tx(texts, 'talk.goodAnswer');
  const n = f.saved?.count ?? f.items.length;
  return f.saved?.code ? tx(texts, `${group}.captionFor`, { n, code: f.saved.code }) : tx(texts, `${group}.caption`, { n });
}

/** Dòng nhỏ dưới chữ lớn theo kiểu chấm (Spec 7.1). */
export function finishLine(f: Finish, texts: Texts): string {
  if (f.kind === 'saved') return tx(texts, 'finish.noneLine');
  if (f.kind === 'scale') return f.average === undefined ? tx(texts, 'tag.notChecked') : tx(texts, 'finish.average', { average: f.average });
  if (f.kind === 'open') return openLine(f, texts);
  if (f.firstCount === f.total) return tx(texts, 'finish.perfect');
  return tx(texts, 'finish.firstOf', { first: f.firstCount, total: f.total });
}

/** Nhãn cuối dòng: bài thang điểm hiện điểm (thêm "practise" khi bỏ qua), bài khác hiện nhãn lượt. */
function ItemTag({ item, texts }: { item: Finish['items'][number]; texts: Texts }) {
  if (item.score === undefined) return <Tag label={item.label} texts={texts} />;
  return <Tag label={item.label} texts={texts} text={tx(texts, item.label === 'practise' ? 'finish.scoreLow' : 'finish.score', { score: item.score })} />;
}

/** Nhãn từng tiêu chí của bài AI xét (60165, Study with AI). */
function CriteriaDetails({ criteria, texts }: { criteria: NonNullable<Finish['criteria']>; texts: Texts }) {
  return (
    <ul className="t-details">
      {criteria.map((c) => (
        <li key={c.text}>
          <span className="t-details__line">{c.text}</span>
          <Tag label={c.label} texts={texts} />
        </li>
      ))}
    </ul>
  );
}

/** `tags` tắt khi nhãn đã nằm ở bảng tiêu chí. */
function ItemDetails({ items, texts, tags = true }: { items: Finish['items']; texts: Texts; tags?: boolean }) {
  return (
    <ol className="t-details">
      {items.map((it) => (
        <li key={it.n}>
          <span className="t-details__n">({it.n})</span>
          <span className="t-details__line">
            {it.prompt && <span className="t-details__sub">{it.prompt}</span>}
            {it.fullLine ?? it.answer}
            {it.key && <b className={it.fullLine ? 't-details__key' : undefined}> → {it.key}</b>}
            {it.reply && <span className="t-details__sub">Coach: {it.reply}</span>}
            {it.example && (
              <span className="t-details__sub t-details__example">
                {tx(texts, 'finish.example')}: {it.example}
              </span>
            )}
            {it.why && (
              <span className="t-details__why">
                <Rich text={it.why} />
              </span>
            )}
          </span>
          {tags && <ItemTag item={it} texts={texts} />}
        </li>
      ))}
    </ol>
  );
}

/** Một dãy của bài sắp xếp: "Order b – c – d – a", nhãn lượt của cả dãy, rồi các câu theo thứ tự đúng (Spec 8.2). */
function GroupDetails({ group, texts }: { group: NonNullable<Finish['groups']>[number]; texts: Texts }) {
  return (
    <section className="t-group">
      {group.name && <h3 className="t-group__name">{group.name}</h3>}
      <p className="t-group__order">
        <b>{tx(texts, 'order.answer', { key: group.order.join(' – ') })}</b>
        <Tag label={group.label} texts={texts} />
      </p>
      <ol className="t-details">
        {group.lines.map((line, i) => (
          <li key={i}>
            <span className="t-details__n">({group.order[i]})</span>
            <span className="t-details__line">{line}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

const NO_SOUND: PlayerCtx = {};

export function FinishCard({
  code,
  finish,
  texts,
  onReset,
  file,
  sound = NO_SOUND,
}: {
  code: string;
  finish: Finish;
  texts: Texts;
  onReset: () => void;
  /** Tệp audio của bài nghe, để phát kèm script. */
  file?: string | undefined;
  sound?: PlayerCtx;
}) {
  const script = finish.script;
  const player = useMemo(() => playerOf(script, file, sound), [script, file, sound]);
  useEffect(() => () => player?.dispose(), [player]);
  return (
    <Card
      tone="done"
      title={tx(texts, 'finish.title', { code })}
      aside={
        <button type="button" className="g-btn g-btn--phone-secondary g-btn--round" aria-label="Reset" title="Reset" onClick={onReset}>
          <Icons.Reset size={16} aria-hidden="true" />
        </button>
      }
      data-testid="finish-card"
    >
      <div className="t-finish">
        <div className="t-finish__badge" aria-hidden="true">
          <Avatar who="coach" mood="happy" />
          <span className="t-finish__tick">
            <Icons.Check size={18} strokeWidth={3} />
          </span>
        </div>
        <div className="t-finish__text">
          <p className="t-big">{tx(texts, finish.kind === 'saved' ? 'finish.saved' : 'finish.congrats')}</p>
          <p className="t-line">
            {finishLine(finish, texts)}
            {finish.simulated && <span className="t-small"> · {tx(texts, 'finish.simulated')}</span>}
          </p>
        </div>
      </div>
      <Disclosure label={tx(texts, 'finish.details')}>
        {finish.kind === 'saved' ? (
          <p>
            <span className="t-muted">{tx(texts, 'finish.yourChoice')}: </span>
            <b>{finish.choice}</b>
          </p>
        ) : (
          <>
            {finish.groups?.map((g, i) => <GroupDetails key={i} group={g} texts={texts} />)}
            {finish.criteria && <CriteriaDetails criteria={finish.criteria} texts={texts} />}
            {finish.items.length > 0 && <ItemDetails items={finish.items} texts={texts} tags={!finish.criteria} />}
          </>
        )}
      </Disclosure>
      {script && player && (
        <Disclosure label={tx(texts, 'finish.script')}>
          <ScriptView
            player={player}
            segments={script}
            labels={{ play: 'Play', stop: 'Stop', tap: tx(texts, 'script.tapWord') }}
          />
        </Disclosure>
      )}
    </Card>
  );
}
