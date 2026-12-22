// Card kết thúc (Spec 4.3; Bộ tiêu chuẩn A5): "xxxxx complete ✓", Congratulations!/Saved!, See details, Script, Reset.
import type { Finish, TryLabel } from '@gsec/content';
import { Card, Disclosure, Icons, ScriptView, simulatedPlayer, type Clock } from '@gsec/ui';
import { useMemo } from 'react';
import { tx, type Texts } from './text';

const TAG_KEY: Record<TryLabel, string> = {
  first: 'tag.first',
  second: 'tag.second',
  third: 'tag.third',
  fourthPlus: 'tag.fourthPlus',
  kept: 'tag.kept',
  practise: 'tag.practise',
};
const TAG_TONE: Record<TryLabel, string> = {
  first: 'ok',
  second: 'fixed',
  third: 'fixed',
  fourthPlus: 'late',
  kept: 'kept',
  practise: 'kept',
};

/** Dòng nhỏ dưới chữ lớn theo kiểu chấm (Spec 7.1). */
export function finishLine(f: Finish, texts: Texts): string {
  if (f.kind === 'saved') return tx(texts, 'finish.noneLine');
  if (f.firstCount === f.total) return tx(texts, 'finish.perfect');
  return tx(texts, 'finish.firstOf', { first: f.firstCount, total: f.total });
}

export function FinishCard({
  code,
  finish,
  texts,
  onReset,
  clock,
  audioRate,
}: {
  code: string;
  finish: Finish;
  texts: Texts;
  onReset: () => void;
  clock?: Clock | undefined;
  audioRate?: number | undefined;
}) {
  const script = finish.script;
  const player = useMemo(
    () => (script && script.length ? simulatedPlayer(Math.max(...script.map((s) => s.end)), clock, audioRate) : null),
    [script, clock, audioRate],
  );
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
      <p className="t-big">{tx(texts, finish.kind === 'saved' ? 'finish.saved' : 'finish.congrats')}</p>
      <p className="t-line">{finishLine(finish, texts)}</p>
      <Disclosure label={tx(texts, 'finish.details')}>
        {finish.kind === 'saved' ? (
          <p>
            <span className="t-muted">{tx(texts, 'finish.yourChoice')}: </span>
            <b>{finish.choice}</b>
          </p>
        ) : (
          <ol className="t-details">
            {finish.items.map((it) => (
              <li key={it.n}>
                <span className="t-details__n">({it.n})</span>
                <span className="t-details__line">
                  {it.fullLine ?? it.answer}
                  {it.key && !it.fullLine && <b> → {it.key}</b>}
                  {it.key && it.fullLine && <b className="t-details__key"> → {it.key}</b>}
                </span>
                <span className={`t-tag t-tag--${TAG_TONE[it.label]}`}>{tx(texts, TAG_KEY[it.label])}</span>
              </li>
            ))}
          </ol>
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
