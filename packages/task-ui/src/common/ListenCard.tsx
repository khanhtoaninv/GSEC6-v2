// Card Listen của bài nghe tổng (Spec 5.4): lượt 1 nghe hết mới hiện bảng đáp án; lượt 2 kéo được, có mốc.
import type { Audio } from '@gsec/content';
import { Card, ListenBar, type Player } from '@gsec/ui';
import { useCallback, useEffect, useState } from 'react';
import { useSimulated } from './player';
import { tx, type Texts } from './text';

export function ListenCard({
  audio,
  player,
  heard,
  onHeard,
  texts,
}: {
  audio: Audio;
  player: Player;
  heard: boolean;
  onHeard: () => void;
  texts: Texts;
}) {
  const [stopped, setStopped] = useState(false);
  const [playing, setPlaying] = useState(false);
  const simulated = useSimulated(player);
  useEffect(
    () =>
      player.subscribe((e) => {
        setPlaying(e.playing);
        if (!heard && !e.playing && !e.ended && e.t === 0) setStopped(true);
        if (e.playing) setStopped(false);
      }),
    [player, heard],
  );
  const done = useCallback(() => onHeard(), [onHeard]);
  const help = heard ? tx(texts, 'listen.pass2') : playing ? tx(texts, 'listen.listening') : stopped ? tx(texts, 'listen.stopped') : tx(texts, 'listen.help');
  return (
    <Card title={tx(texts, 'listen.title')} aside={simulated ? tx(texts, 'listen.simulated') : undefined} data-testid="listen-card">
      <ListenBar
        player={player}
        pass={heard ? 'free' : 'first'}
        segments={audio.segments}
        onFirstDone={done}
        labels={{ play: 'Play', stop: 'Stop', seek: tx(texts, 'listen.title'), part: (l) => `Part ${l}` }}
      />
      <p className="g-help" aria-live="polite">
        {help}
      </p>
    </Card>
  );
}
